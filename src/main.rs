use actix_web::{App, HttpResponse, HttpServer, error, web};
use rusqlite::{Connection, OptionalExtension, params};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::{io, sync::Mutex};

mod accounts;
mod learning;
mod observability;
mod wrong_book;

use accounts::Account;

type Db = web::Data<Mutex<Connection>>;
type Response = actix_web::Result<HttpResponse>;

const MAX_LEVEL: usize = 6;

#[derive(Serialize, Deserialize)]
struct Question {
    prompt: String,
    answer: u32,
}

impl Question {
    fn generate(level: usize) -> Self {
        if level == 3 {
            return Self::two_steps();
        }
        let number = |max| rand::random_range(1..=max);
        let operation = match level {
            5 => rand::random_range(2..=3),
            6 => rand::random_range(0..=3),
            _ => rand::random_range(0..=1),
        };
        let limit = match level {
            1 => 10,
            2 => 20,
            _ => 100,
        };
        let (left, sign, right, answer) = match operation {
            0 => {
                let left = number(limit - 1);
                let right = number(limit - left);
                (left, "+", right, left + right)
            }
            1 => {
                let left = number(limit);
                let right = number(left);
                (left, "−", right, left - right)
            }
            _ => {
                let max = if level == 5 { 5 } else { 10 };
                let a = number(max);
                let b = number(max);
                if operation == 2 {
                    (a, "×", b, a * b)
                } else {
                    (a * b, "÷", b, a)
                }
            }
        };
        Self { prompt: format!("{left} {sign} {right}"), answer }
    }

    fn two_steps() -> Self {
        let first = rand::random_range(2..=17);
        let mut answer = first;
        let mut prompt = first.to_string();
        // Keep the first result away from the boundaries so the second step can use either sign.
        for (minimum, maximum) in [(1, 18), (0, 19)] {
            let (sign, operand) = if rand::random::<bool>() {
                let operand = rand::random_range(1..=maximum - answer);
                answer += operand;
                ('+', operand)
            } else {
                let operand = rand::random_range(1..=answer - minimum);
                answer -= operand;
                ('−', operand)
            };
            prompt.push_str(&format!(" {sign} {operand}"));
        }
        Self { prompt, answer }
    }
}

#[derive(Serialize, Deserialize)]
struct Session {
    level: usize,
    questions: Vec<Question>,
    answers: Vec<u32>,
    #[serde(default)]
    unlocked: Option<usize>,
}

impl Session {
    fn correct(&self) -> usize {
        self.questions.iter().zip(&self.answers)
            .filter(|(question, answer)| question.answer == **answer).count()
    }

    fn review(&self) -> Vec<serde_json::Value> {
        self.questions.iter().zip(&self.answers).map(|(q, answer)| {
            json!({"prompt": q.prompt, "expected": q.answer, "answer": answer})
        }).collect()
    }
}

#[derive(Deserialize)]
struct Start {
    count: usize,
    level: Option<usize>,
}

#[derive(Deserialize)]
struct Answer {
    index: usize,
    value: u32,
}

fn internal(err: impl std::fmt::Display) -> actix_web::Error {
    observability::diagnostic("ERROR", &err.to_string());
    error::ErrorInternalServerError("Could not save or load practice data")
}

fn level(connection: &Connection, user: i64) -> rusqlite::Result<usize> {
    connection.query_row("SELECT level FROM progress WHERE id = ?1", [user], |row| row.get(0))
}

async fn start(Account(user): Account, db: Db, body: web::Json<Start>) -> Response {
    if !(1..=100).contains(&body.count) {
        return Err(error::ErrorBadRequest("Choose between 1 and 100 questions"));
    }
    let connection = db.lock().map_err(internal)?;
    let level = match body.level {
        Some(level) if (1..=MAX_LEVEL).contains(&level) => level,
        Some(_) => return Err(error::ErrorBadRequest("Choose a valid difficulty level")),
        None => level(&connection, user).map_err(internal)?,
    };
    let session = Session {
        level,
        questions: (0..body.count).map(|_| Question::generate(level)).collect(),
        answers: Vec::new(),
        unlocked: None,
    };
    connection.execute(
        "INSERT INTO sessions (data, user_id) VALUES (?1, ?2)",
        params![serde_json::to_string(&session).map_err(internal)?, user],
    ).map_err(internal)?;
    Ok(HttpResponse::Ok().json(json!({
        "id": connection.last_insert_rowid(),
        "level": level,
        "prompt": session.questions[0].prompt
    })))
}

async fn answer(Account(user): Account, db: Db, id: web::Path<i64>, body: web::Json<Answer>) -> Response {
    let mut connection = db.lock().map_err(internal)?;
    let transaction = connection.transaction().map_err(internal)?;
    let data: String = transaction.query_row(
        "SELECT data FROM sessions WHERE id = ?1 AND user_id = ?2", params![*id, user], |row| row.get(0),
    ).optional().map_err(internal)?.ok_or_else(|| error::ErrorNotFound("Practice round expired"))?;
    let mut session: Session = serde_json::from_str(&data).map_err(internal)?;
    let question = session.questions.get(body.index)
        .ok_or_else(|| error::ErrorConflict("Question is out of sequence"))?;
    let count = session.questions.len();
    let expected = question.answer;
    let was_correct = expected == body.value;
    match session.answers.get(body.index) {
        Some(previous) if *previous == body.value => {}
        None if body.index == session.answers.len() => {
            if !was_correct {
                wrong_book::record_miss(&transaction, user, &question.prompt, expected).map_err(internal)?;
            }
            session.answers.push(body.value);
            if session.answers.len() == count {
                let correct = session.correct();
                if count >= 5 && correct * 100 >= count * 80 && session.level < MAX_LEVEL {
                    let updated = transaction.execute(
                        "UPDATE progress SET level = ?1 WHERE id = ?3 AND level = ?2",
                        params![session.level + 1, session.level, user],
                    ).map_err(internal)?;
                    if updated == 1 {
                        session.unlocked = Some(session.level + 1);
                    }
                }
                transaction.execute(
                    "UPDATE sessions SET completed = datetime('now'), total = ?1, correct = ?2 WHERE id = ?3",
                    params![count, correct, *id],
                ).map_err(internal)?;
            }
            transaction.execute(
                "UPDATE sessions SET data = ?1 WHERE id = ?2",
                params![serde_json::to_string(&session).map_err(internal)?, *id],
            ).map_err(internal)?;
        }
        _ => return Err(error::ErrorConflict("Question is out of sequence")),
    }
    let next = session.questions.get(body.index + 1).map(|q| &q.prompt);
    transaction.commit().map_err(internal)?;
    Ok(HttpResponse::Ok().json(json!({
        "correct": was_correct, "expected": expected, "next": next,
        "score": session.correct(), "unlocked": session.unlocked
    })))
}

async fn progress(Account(user): Account, db: Db) -> Response {
    let connection = db.lock().map_err(internal)?;
    Ok(HttpResponse::Ok().json(json!({
        "level": level(&connection, user).map_err(internal)?,
        "streakTarget": wrong_book::target(&connection, user).map_err(internal)?
    })))
}

async fn stats(Account(user): Account, db: Db) -> Response {
    let connection = db.lock().map_err(internal)?;
    let level = level(&connection, user).map_err(internal)?;
    let (rounds, total, correct): (u64, u64, u64) = connection.query_row(
        "SELECT COUNT(completed), COALESCE(SUM(total), 0), COALESCE(SUM(correct), 0) FROM sessions WHERE user_id = ?1",
        [user], |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
    ).map_err(internal)?;
    let daily = {
        let mut statement = connection.prepare(
            "WITH RECURSIVE days(day) AS (
                VALUES(date('now', '-6 days'))
                UNION ALL SELECT date(day, '+1 day') FROM days WHERE day < date('now')
             ), activity AS (
                SELECT date(completed) AS day, COUNT(*) AS rounds, SUM(total) AS total,
                       SUM(correct) AS correct
                FROM sessions WHERE user_id = ?1 AND completed >= date('now', '-6 days') GROUP BY date(completed)
             )
             SELECT days.day, COALESCE(rounds, 0), COALESCE(total, 0), COALESCE(correct, 0)
             FROM days LEFT JOIN activity USING(day) ORDER BY day",
        ).map_err(internal)?;
        statement.query_map([user], |row| {
            Ok(json!({
                "day": row.get::<_, String>(0)?,
                "rounds": row.get::<_, u64>(1)?,
                "total": row.get::<_, u64>(2)?,
                "correct": row.get::<_, u64>(3)?
            }))
        }).map_err(internal)?.collect::<rusqlite::Result<Vec<_>>>().map_err(internal)?
    };

    let operations = {
        let mut statement = connection.prepare(
            "WITH answers AS (
                SELECT CASE
                         WHEN length(q.value ->> '$.prompt') - length(replace(q.value ->> '$.prompt', ' ', '')) = 4
                         THEN 'mixed'
                         ELSE substr(q.value ->> '$.prompt', instr(q.value ->> '$.prompt', ' ') + 1, 1)
                       END AS symbol,
                       (q.value ->> '$.answer') = (sessions.data ->> ('$.answers[' || q.key || ']')) AS correct
                FROM sessions, json_each(sessions.data, '$.questions') AS q
                WHERE user_id = ?1 AND completed IS NOT NULL
             )
             SELECT symbol, COUNT(*), SUM(correct) FROM answers GROUP BY symbol",
        ).map_err(internal)?;
        statement.query_map([user], |row| {
            Ok((row.get::<_, String>(0)?, json!({
                "total": row.get::<_, u64>(1)?,
                "correct": row.get::<_, u64>(2)?
            })))
        }).map_err(internal)?.collect::<rusqlite::Result<serde_json::Map<_, _>>>().map_err(internal)?
    };
    Ok(HttpResponse::Ok().json(json!({
        "level": level, "rounds": rounds, "total": total, "correct": correct,
        "daily": daily, "operations": operations
    })))
}

#[derive(Deserialize)]
struct HistoryPage {
    #[serde(default)]
    offset: u32,
}

async fn history(Account(user): Account, db: Db, page: web::Query<HistoryPage>) -> Response {
    let connection = db.lock().map_err(internal)?;
    let mut statement = connection.prepare(
        "SELECT id, data, completed, correct, total FROM sessions WHERE user_id = ?1 AND completed IS NOT NULL
         ORDER BY completed DESC, id DESC LIMIT 11 OFFSET ?2",
    ).map_err(internal)?;
    let rows = statement.query_map(params![user, page.offset], |row| {
        Ok((row.get::<_, i64>(0)?, row.get::<_, String>(1)?, row.get::<_, String>(2)?,
            row.get::<_, u32>(3)?, row.get::<_, u32>(4)?))
    }).map_err(internal)?;
    let mut sessions = Vec::new();
    for row in rows {
        let (id, data, completed, correct, total) = row.map_err(internal)?;
        let session: Session = serde_json::from_str(&data).map_err(internal)?;
        sessions.push(json!({
            "id": id, "level": session.level, "date": completed.replace(' ', "T") + "Z",
            "correct": correct, "total": total, "answers": session.review()
        }));
    }
    let more = sessions.len() > 10;
    sessions.truncate(10);
    Ok(HttpResponse::Ok().json(json!({"sessions": sessions, "more": more})))
}

fn initialize(connection: &Connection) -> rusqlite::Result<()> {
    connection.busy_timeout(std::time::Duration::from_secs(5))?;
    connection.pragma_update(None, "foreign_keys", "ON")?;
    let transaction = rusqlite::Transaction::new_unchecked(connection, rusqlite::TransactionBehavior::Immediate)?;
    let version: u32 = transaction.pragma_query_value(None, "user_version", |row| row.get(0))?;
    if version < 2 {
        let legacy: bool = transaction.query_row(
            "SELECT EXISTS(SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'sessions')",
            [], |row| row.get(0),
        )?;
        transaction.execute_batch(
            "CREATE TABLE IF NOT EXISTS sessions (
                id INTEGER PRIMARY KEY, data TEXT NOT NULL, completed TEXT, total INTEGER, correct INTEGER
             );
             CREATE TABLE IF NOT EXISTS progress (id INTEGER PRIMARY KEY, level INTEGER NOT NULL);
             INSERT OR IGNORE INTO progress VALUES (1, 1);",
        )?;
        if version < 1 {
            // Preserve each saved difficulty's arithmetic when moving two-step practice to level 3.
            transaction.execute_batch(
                "UPDATE progress SET level = CASE level WHEN 6 THEN 3 ELSE level + 1 END
                     WHERE level BETWEEN 3 AND 6;
                 UPDATE sessions
                 SET data = json_set(data, '$.level', CASE data ->> '$.level'
                     WHEN 6 THEN 3 ELSE (data ->> '$.level') + 1 END)
                 WHERE (data ->> '$.level') BETWEEN 3 AND 6;
                 UPDATE sessions
                 SET data = json_set(data, '$.unlocked', CASE data ->> '$.unlocked'
                     WHEN 6 THEN 3 ELSE (data ->> '$.unlocked') + 1 END)
                 WHERE (data ->> '$.unlocked') BETWEEN 3 AND 6;",
            )?;
        }
        wrong_book::initialize_legacy(&transaction)?;
        transaction.execute_batch(include_str!("../db/accounts.sql"))?;
        if !legacy {
            transaction.execute_batch(
                "DELETE FROM progress WHERE id = 0; DELETE FROM wrong_book_settings WHERE id = 0;",
            )?;
        }
    }
    learning::seed(&transaction)?;
    transaction.commit()
}

fn routes(config: &mut web::ServiceConfig) {
    let assets: &[(&str, &str, &'static [u8])] = &[
        ("/", "text/html; charset=utf-8", include_bytes!("../web/index.html")),
        ("/style.css", "text/css; charset=utf-8", include_bytes!("../web/style.css")),
        ("/account.js", "text/javascript; charset=utf-8", include_bytes!("../web/account.js")),
        ("/app.js", "text/javascript; charset=utf-8", include_bytes!("../web/app.js")),
        ("/math-lesson.js", "text/javascript; charset=utf-8", include_bytes!("../web/math-lesson.js")),
        ("/english.js", "text/javascript; charset=utf-8", include_bytes!("../web/english.js")),
        ("/sw.js", "text/javascript; charset=utf-8", include_bytes!("../web/sw.js")),
        ("/manifest.webmanifest", "application/manifest+json", include_bytes!("../web/manifest.webmanifest")),
        ("/icons/icon-192.png", "image/png", include_bytes!("../web/icons/icon-192.png")),
        ("/icons/icon-512.png", "image/png", include_bytes!("../web/icons/icon-512.png")),
        ("/icons/apple-touch-icon.png", "image/png", include_bytes!("../web/icons/apple-touch-icon.png")),
        ("/icons/favicon.png", "image/png", include_bytes!("../web/icons/favicon.png")),
    ];
    for &(path, content_type, contents) in assets {
        config.route(path, web::get().to(move || async move {
            HttpResponse::Ok()
                .insert_header(("Cache-Control", "no-cache"))
                .content_type(content_type)
                .body(contents)
        }));
    }
    config
        .route("/materials/{name}", web::get().to(learning::material))
        .route("/english-voice.flac", web::get().to(|db| learning::material(db, web::Path::from("english-voice.flac".to_owned()))))
        .service(web::scope("/api")
            .wrap(actix_web::middleware::DefaultHeaders::new().add(("Cache-Control", "no-store")))
            .route("/account", web::get().to(accounts::current))
            .route("/account/register", web::post().to(accounts::register))
            .route("/account/login", web::post().to(accounts::login))
            .route("/account/logout", web::post().to(accounts::logout))
            .route("/records", web::get().to(learning::records))
            .route("/records/{key}", web::put().to(learning::save).app_data(web::JsonConfig::default().limit(4 * 1024 * 1024)))
            .route("/start", web::post().to(start))
            .route("/answer/{id}", web::post().to(answer))
            .route("/progress", web::get().to(progress))
            .route("/stats", web::get().to(stats))
            .route("/history", web::get().to(history))
            .route("/wrong-book", web::get().to(wrong_book::list))
            .route("/wrong-book/settings", web::put().to(wrong_book::save_settings))
            .route("/wrong-book/{id}", web::post().to(wrong_book::retry)));
}

#[actix_web::main]
async fn main() -> io::Result<()> {
    let arguments: Vec<_> = std::env::args().skip(1).collect();
    if arguments.as_slice() == ["report"] {
        return observability::report();
    }
    let claim = match arguments.as_slice() {
        [] => None,
        [command, username] if command == "claim-legacy" => Some(username),
        _ => return Err(io::Error::new(
            io::ErrorKind::InvalidInput, "Usage: kidsgarden [claim-legacy USERNAME | report]",
        )),
    };
    let path = std::env::var_os("KIDSGARDEN_DB").or_else(|| std::env::var_os("MATH_DB"))
        .unwrap_or_else(|| std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("practice.sqlite3").into());
    let mut connection = Connection::open(path).map_err(io::Error::other)
        .inspect_err(|err| observability::diagnostic("ERROR", &format!("Open database: {err}")))?;
    initialize(&connection).map_err(io::Error::other)
        .inspect_err(|err| observability::diagnostic("ERROR", &format!("Initialize database: {err}")))?;
    if let Some(username) = claim {
        accounts::claim_legacy(&mut connection, username).map_err(|err| io::Error::other(err.to_string()))?;
        println!("Legacy math records transferred.");
        return Ok(());
    }
    let bind = std::env::var("KIDSGARDEN_BIND").unwrap_or_else(|_| "0.0.0.0:3010".to_owned())
        .parse::<std::net::SocketAddr>()
        .map_err(|err| io::Error::new(io::ErrorKind::InvalidInput, format!("KIDSGARDEN_BIND: {err}")))?;
    let db = web::Data::new(Mutex::new(connection));
    let server = HttpServer::new(move || {
        App::new()
            .app_data(db.clone())
            .app_data(web::JsonConfig::default().limit(1024))
            .wrap_fn(observability::request)
            .configure(routes)
    }).bind(bind)
        .inspect_err(|err| observability::diagnostic("ERROR", &format!("Listen on {bind}: {err}")))?;
    observability::diagnostic("INFO", &format!("kidsgarden listening on {bind}"));
    println!("kidsgarden is listening on http://{bind}");
    let result = server.run().await;
    observability::diagnostic("INFO", "kidsgarden stopped");
    result
}

#[cfg(test)]
mod tests {
    use super::*;
    use actix_web::test;

    #[actix_web::test]
    async fn existing_levels_are_reordered_once() {
        let connection = Connection::open_in_memory().unwrap();
        connection.execute_batch(
            r#"CREATE TABLE sessions (id INTEGER PRIMARY KEY, data TEXT NOT NULL, completed TEXT, total INTEGER, correct INTEGER);
             CREATE TABLE progress (id INTEGER PRIMARY KEY, level INTEGER NOT NULL);
             INSERT INTO progress VALUES (1, 6);
             INSERT INTO sessions (data) VALUES
                ('{"level":5,"unlocked":6,"questions":[],"answers":[]}'),
                ('{"level":6,"questions":[],"answers":[]}');"#,
        ).unwrap();
        initialize(&connection).unwrap();
        initialize(&connection).unwrap();
        assert_eq!(level(&connection, 0).unwrap(), 3);
        let data: String = connection.query_row("SELECT data FROM sessions WHERE id = 1", [], |row| row.get(0)).unwrap();
        let previous: Session = serde_json::from_str(&data).unwrap();
        assert_eq!(previous.level, 6);
        assert_eq!(previous.unlocked, Some(3));
        let data: String = connection.query_row("SELECT data FROM sessions WHERE id = 2", [], |row| row.get(0)).unwrap();
        assert_eq!(serde_json::from_str::<Session>(&data).unwrap().level, 3);
    }

    #[actix_web::test]
    async fn level_three_uses_two_steps_with_values_below_twenty() {
        for _ in 0..200 {
            let question = Question::generate(3);
            let terms: Vec<_> = question.prompt.split_whitespace().collect();
            assert_eq!(terms.len(), 5);
            let mut result: i32 = terms[0].parse().unwrap();
            assert!((0..20).contains(&result));
            for pair in terms[1..].chunks_exact(2) {
                let operand: i32 = pair[1].parse().unwrap();
                assert!((1..20).contains(&operand));
                match pair[0] {
                    "+" => result += operand,
                    "−" => result -= operand,
                    sign => panic!("Unexpected operation: {sign}"),
                }
                assert!((0..20).contains(&result));
            }
            assert_eq!(result as u32, question.answer);
        }
    }

    #[actix_web::test]
    async fn round_progress_and_review_persist() {
        let path = std::env::temp_dir().join(format!("kidsgarden-{}.sqlite3", rand::random::<u64>()));
        let connection = Connection::open(&path).unwrap();
        initialize(&connection).unwrap();
        accounts::test_user(&connection, 1);
        let cookie = accounts::test_cookie(&connection, 1);
        let app = test::init_service(
            App::new().app_data(web::Data::new(Mutex::new(connection))).configure(routes),
        ).await;

        let invalid = test::TestRequest::post().uri("/api/start").insert_header(("Cookie", cookie.as_str())).set_json(json!({"count": 0}));
        assert_eq!(test::call_service(&app, invalid.to_request()).await.status(), 400);
        let start = test::TestRequest::post().uri("/api/start").insert_header(("Cookie", cookie.as_str())).set_json(json!({"count": 5}));
        let started: serde_json::Value = test::call_and_read_body_json(&app, start.to_request()).await;
        assert_eq!(started["level"], 1);
        let mut prompt = started["prompt"].as_str().unwrap().to_owned();
        let uri = format!("/api/answer/{}", started["id"].as_i64().unwrap());
        let mut final_body = json!(null);
        for index in 0..5 {
            let terms: Vec<_> = prompt.split_whitespace().collect();
            let left: u32 = terms[0].parse().unwrap();
            let right: u32 = terms[2].parse().unwrap();
            let expected = if terms[1] == "+" { left + right } else { left - right };
            let body = json!({"index": index, "value": expected + u32::from(index == 0)});
            let request = test::TestRequest::post().uri(&uri).insert_header(("Cookie", cookie.as_str())).set_json(&body);
            let reply: serde_json::Value = test::call_and_read_body_json(&app, request.to_request()).await;
            assert_eq!(reply["correct"], index != 0);
            assert_eq!(reply["expected"], expected);
            if index < 4 {
                prompt = reply["next"].as_str().unwrap().to_owned();
            } else {
                assert!(reply["next"].is_null());
                assert_eq!(reply["unlocked"], 2);
                final_body = body;
            }
        }
        let retry = test::TestRequest::post().uri(&uri).insert_header(("Cookie", cookie.as_str())).set_json(final_body);
        let reply: serde_json::Value = test::call_and_read_body_json(&app, retry.to_request()).await;
        assert_eq!(reply["unlocked"], 2);
        drop(app);

        let reopened = Connection::open(&path).unwrap();
        let app = test::init_service(
            App::new().app_data(web::Data::new(Mutex::new(reopened))).configure(routes),
        ).await;
        let stats = test::TestRequest::get().uri("/api/stats").insert_header(("Cookie", cookie.as_str())).to_request();
        let stats: serde_json::Value = test::call_and_read_body_json(&app, stats).await;
        assert_eq!(stats["level"], 2);
        assert_eq!(stats["rounds"], 1);
        assert_eq!(stats["total"], 5);
        assert_eq!(stats["correct"], 4);
        let daily = stats["daily"].as_array().unwrap();
        assert_eq!(daily.len(), 7);
        assert_eq!(daily[6]["total"], 5);
        assert_eq!(daily[6]["correct"], 4);
        let operations = stats["operations"].as_object().unwrap();
        assert_eq!(operations.values().map(|op| op["total"].as_u64().unwrap()).sum::<u64>(), 5);
        assert_eq!(operations.values().map(|op| op["correct"].as_u64().unwrap()).sum::<u64>(), 4);

        let selected = test::TestRequest::post().uri("/api/start").insert_header(("Cookie", cookie.as_str()))
            .set_json(json!({"count": 1, "level": 5})).to_request();
        let selected: serde_json::Value = test::call_and_read_body_json(&app, selected).await;
        assert_eq!(selected["level"], 5);
        let prompt = selected["prompt"].as_str().unwrap();
        assert!(prompt.contains('×') || prompt.contains('÷'));
        let invalid = test::TestRequest::post().uri("/api/start").insert_header(("Cookie", cookie.as_str()))
            .set_json(json!({"count": 1, "level": 7})).to_request();
        assert_eq!(test::call_service(&app, invalid).await.status(), 400);
        let log = test::TestRequest::get().uri("/api/history").insert_header(("Cookie", cookie.as_str())).to_request();
        let log: serde_json::Value = test::call_and_read_body_json(&app, log).await;
        assert_eq!(log["sessions"][0]["answers"].as_array().unwrap().len(), 5);
        assert_ne!(log["sessions"][0]["answers"][0]["answer"], log["sessions"][0]["answers"][0]["expected"]);
        let request = test::TestRequest::get().uri("/api/wrong-book").insert_header(("Cookie", cookie.as_str())).to_request();
        let book: serde_json::Value = test::call_and_read_body_json(&app, request).await;
        assert_eq!(book["items"].as_array().unwrap().len(), 1);

        let selected = test::TestRequest::post().uri("/api/start").insert_header(("Cookie", cookie.as_str()))
            .set_json(json!({"count": 1, "level": 3})).to_request();
        let selected: serde_json::Value = test::call_and_read_body_json(&app, selected).await;
        assert_eq!(selected["level"], 3);
        let answer_url = format!("/api/answer/{}", selected["id"].as_i64().unwrap());
        let attempt = test::TestRequest::post().uri(&answer_url).insert_header(("Cookie", cookie.as_str()))
            .set_json(json!({"index": 0, "value": 99})).to_request();
        assert_eq!(test::call_service(&app, attempt).await.status(), 200);
        let stats = test::TestRequest::get().uri("/api/stats").insert_header(("Cookie", cookie.as_str())).to_request();
        let stats: serde_json::Value = test::call_and_read_body_json(&app, stats).await;
        assert_eq!(stats["operations"]["mixed"], json!({"total": 1, "correct": 0}));

        let manifest = test::TestRequest::get().uri("/manifest.webmanifest").to_request();
        let manifest: serde_json::Value = test::call_and_read_body_json(&app, manifest).await;
        assert_eq!(manifest["display"], "standalone");
        for icon in manifest["icons"].as_array().unwrap() {
            let request = test::TestRequest::get().uri(icon["src"].as_str().unwrap()).to_request();
            let png = test::call_and_read_body(&app, request).await;
            assert!(png.starts_with(b"\x89PNG\r\n\x1a\n"));
        }
        let worker = test::TestRequest::get().uri("/sw.js").to_request();
        assert_eq!(test::call_service(&app, worker).await.status(), 200);
        let home = test::TestRequest::get().uri("/").to_request();
        assert_eq!(test::call_service(&app, home).await.status(), 200);
        drop(app);
        std::fs::remove_file(path).unwrap();
    }
}
