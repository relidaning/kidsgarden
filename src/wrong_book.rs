use super::{Account, Db, Response, internal};
use actix_web::{HttpResponse, error, web};
use rusqlite::{Connection, OptionalExtension, params};
use serde::{Deserialize, Serialize};
use serde_json::json;

const MAX_TARGET: u32 = 20;

pub fn initialize_legacy(connection: &Connection) -> rusqlite::Result<()> {
    connection.execute_batch(
        "CREATE TABLE IF NOT EXISTS wrong_book (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            prompt TEXT NOT NULL UNIQUE, expected INTEGER NOT NULL,
            streak INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 0
         );
         CREATE TABLE IF NOT EXISTS wrong_book_settings (id INTEGER PRIMARY KEY, target INTEGER NOT NULL);",
    )?;
    let first_run = connection.execute("INSERT OR IGNORE INTO wrong_book_settings VALUES (1, 3)", [])?;
    if first_run == 1 {
        connection.execute(
            "INSERT OR IGNORE INTO wrong_book (prompt, expected)
             SELECT q.value ->> '$.prompt', q.value ->> '$.answer'
             FROM sessions, json_each(sessions.data, '$.questions') AS q
             WHERE (sessions.data ->> ('$.answers[' || q.key || ']')) <> (q.value ->> '$.answer')",
            [],
        )?;
    }
    Ok(())
}

pub fn record_miss(connection: &Connection, user: i64, prompt: &str, expected: u32) -> rusqlite::Result<()> {
    connection.execute(
        "INSERT INTO wrong_book (prompt, expected, user_id) VALUES (?1, ?2, ?3)
         ON CONFLICT(user_id, prompt) DO UPDATE SET streak = 0, revision = revision + 1",
        params![prompt, expected, user],
    )?;
    Ok(())
}

pub fn target(connection: &Connection, user: i64) -> rusqlite::Result<u32> {
    connection.query_row("SELECT target FROM wrong_book_settings WHERE id = ?1", [user], |row| row.get(0))
}

#[derive(Deserialize)]
pub struct Settings {
    target: u32,
}

pub async fn save_settings(Account(user): Account, db: Db, settings: web::Json<Settings>) -> Response {
    if !(1..=MAX_TARGET).contains(&settings.target) {
        return Err(error::ErrorBadRequest("Choose a streak from 1 to 20"));
    }
    let connection = db.lock().map_err(internal)?;
    connection.execute(
        "UPDATE wrong_book_settings SET target = ?1 WHERE id = ?2",
        params![settings.target, user],
    ).map_err(internal)?;
    Ok(HttpResponse::Ok().json(json!({"target": settings.target})))
}

#[derive(Serialize)]
struct Item {
    id: i64,
    prompt: String,
    streak: u32,
    revision: u64,
}

pub async fn list(Account(user): Account, db: Db) -> Response {
    let connection = db.lock().map_err(internal)?;
    let mut statement = connection.prepare(
        "SELECT id, prompt, streak, revision FROM wrong_book WHERE user_id = ?1 ORDER BY id DESC",
    ).map_err(internal)?;
    let items = statement.query_map([user], |row| Ok(Item {
        id: row.get(0)?, prompt: row.get(1)?, streak: row.get(2)?, revision: row.get(3)?,
    })).map_err(internal)?.collect::<rusqlite::Result<Vec<_>>>().map_err(internal)?;
    Ok(HttpResponse::Ok().json(json!({"target": target(&connection, user).map_err(internal)?, "items": items})))
}

#[derive(Deserialize)]
pub struct Retry {
    revision: u64,
    value: u32,
}

pub async fn retry(Account(user): Account, db: Db, id: web::Path<i64>, body: web::Json<Retry>) -> Response {
    let mut connection = db.lock().map_err(internal)?;
    let transaction = connection.transaction().map_err(internal)?;
    let item = transaction.query_row(
        "SELECT expected, streak FROM wrong_book WHERE id = ?1 AND revision = ?2 AND user_id = ?3",
        params![*id, body.revision, user],
        |row| Ok((row.get::<_, u32>(0)?, row.get::<_, u32>(1)?)),
    ).optional().map_err(internal)?;
    let (expected, previous_streak) = item.ok_or_else(|| error::ErrorConflict("This item changed"))?;
    let correct = expected == body.value;
    let streak = if correct { previous_streak + 1 } else { 0 };
    let target = target(&transaction, user).map_err(internal)?;
    let mastered = streak >= target;
    if mastered {
        transaction.execute("DELETE FROM wrong_book WHERE id = ?1", [*id]).map_err(internal)?;
    } else {
        transaction.execute(
            "UPDATE wrong_book SET streak = ?1, revision = revision + 1 WHERE id = ?2",
            params![streak, *id],
        ).map_err(internal)?;
    }
    transaction.commit().map_err(internal)?;
    Ok(HttpResponse::Ok().json(json!({
        "correct": correct, "expected": expected, "streak": streak,
        "target": target, "mastered": mastered, "revision": body.revision + 1
    })))
}

#[cfg(test)]
mod tests {
    use super::*;
    use actix_web::{App, test};
    use serde_json::Value;
    use std::sync::Mutex;

    #[actix_web::test]
    async fn imports_misses_and_requires_a_consecutive_streak() {
        let path = std::env::temp_dir().join(format!("wrong-book-{}.sqlite3", rand::random::<u64>()));
        let mut connection = Connection::open(&path).unwrap();
        connection.execute_batch(
            "CREATE TABLE sessions (id INTEGER PRIMARY KEY, data TEXT NOT NULL, completed TEXT, total INTEGER, correct INTEGER);",
        ).unwrap();
        let old_round = json!({
            "level": 1,
            "questions": [
                {"prompt": "2 + 2", "answer": 4},
                {"prompt": "2 + 2", "answer": 4},
                {"prompt": "3 + 3", "answer": 6}
            ],
            "answers": [3, 5, 6]
        });
        connection.execute("INSERT INTO sessions (data) VALUES (?1)", [old_round.to_string()]).unwrap();
        crate::initialize(&connection).unwrap();
        crate::accounts::test_user(&connection, 1);
        crate::accounts::claim_legacy(&mut connection, "tester1").unwrap();
        let cookie = crate::accounts::test_cookie(&connection, 1);
        let app = test::init_service(
            App::new().app_data(web::Data::new(Mutex::new(connection))).configure(crate::routes),
        ).await;
        let request = test::TestRequest::get().uri("/api/wrong-book").insert_header(("Cookie", cookie.as_str())).to_request();
        let book: Value = test::call_and_read_body_json(&app, request).await;
        assert_eq!(book["target"], 3);
        let items = book["items"].as_array().unwrap();
        assert_eq!(items.len(), 1);
        assert_eq!(items[0]["prompt"], "2 + 2");
        assert!(items[0].get("expected").is_none());
        let url = format!("/api/wrong-book/{}", items[0]["id"].as_i64().unwrap());

        let request = test::TestRequest::put().uri("/api/wrong-book/settings").insert_header(("Cookie", cookie.as_str()))
            .set_json(json!({"target": 2})).to_request();
        let settings: Value = test::call_and_read_body_json(&app, request).await;
        assert_eq!(settings["target"], 2);

        for (revision, value, streak, mastered) in [(0, 4, 1, false), (1, 5, 0, false), (2, 4, 1, false), (3, 4, 2, true)] {
            let request = test::TestRequest::post().uri(&url).insert_header(("Cookie", cookie.as_str()))
                .set_json(json!({"value": value, "revision": revision})).to_request();
            let reply: Value = test::call_and_read_body_json(&app, request).await;
            assert_eq!(reply["streak"], streak);
            assert_eq!(reply["mastered"], mastered);
            let duplicate = test::TestRequest::post().uri(&url).insert_header(("Cookie", cookie.as_str()))
                .set_json(json!({"value": value, "revision": revision})).to_request();
            assert_eq!(test::call_service(&app, duplicate).await.status(), 409);
        }
        drop(app);

        let reopened = Connection::open(&path).unwrap();
        crate::initialize(&reopened).unwrap();
        assert_eq!(target(&reopened, 1).unwrap(), 2);
        let count: u32 = reopened.query_row("SELECT COUNT(*) FROM wrong_book", [], |row| row.get(0)).unwrap();
        assert_eq!(count, 0);
        drop(reopened);
        std::fs::remove_file(path).unwrap();
    }
}
