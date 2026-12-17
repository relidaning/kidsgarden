use super::{Db, Response, accounts::Account, internal};
use actix_web::{HttpResponse, error, web};
use rusqlite::{Connection, OptionalExtension, params};
use serde::Deserialize;
use serde_json::json;

const MATERIALS: &[(&str, &str, &[u8])] = &[
    ("english-lessons", "application/json", include_bytes!("../db/english-lessons.json")),
    ("english-clips", "application/json", include_bytes!("../db/english-clips.json")),
    ("math-plans", "application/json", include_bytes!("../db/math-plans.json")),
    ("english-voice.flac", "audio/flac", include_bytes!("../db/english-voice.flac")),
];

const RECORD_KEYS: &[&str] = &[
    "kidsGarden.mathRound.v1", "kidsGarden.mathLesson.v1", "kidsGarden.studyTime.v1",
    "englishGarden.completed.v1", "englishGarden.activity.v1", "englishGarden.resume.v1",
    "language", "questionCount", "difficulty", "difficultyOrder",
];

pub fn seed(connection: &Connection) -> rusqlite::Result<()> {
    for (name, content_type, content) in MATERIALS {
        let hash = openssl::sha::sha256(content);
        connection.execute(
            "INSERT INTO materials (name, content_type, content, seed_hash) VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT(name) DO UPDATE SET content_type = excluded.content_type,
                content = excluded.content, seed_hash = excluded.seed_hash
             WHERE materials.seed_hash <> excluded.seed_hash",
            params![name, content_type, content, hash.as_slice()],
        )?;
    }
    Ok(())
}

pub async fn material(db: Db, name: web::Path<String>) -> Response {
    let connection = db.lock().map_err(internal)?;
    let (content_type, bytes): (String, Vec<u8>) = connection.query_row(
        "SELECT content_type, content FROM materials WHERE name = ?1",
        [name.as_str()], |row| Ok((row.get(0)?, row.get(1)?)),
    ).optional().map_err(internal)?.ok_or_else(|| error::ErrorNotFound("Material not found"))?;
    Ok(HttpResponse::Ok().insert_header(("Cache-Control", "no-cache")).content_type(content_type).body(bytes))
}

pub async fn records(db: Db, Account(user): Account) -> Response {
    let connection = db.lock().map_err(internal)?;
    let mut statement = connection.prepare(
        "SELECT key, value, revision FROM learning_records WHERE user_id = ?1",
    ).map_err(internal)?;
    let records = statement.query_map([user], |row| {
        Ok((row.get::<_, String>(0)?, json!({
            "value": row.get::<_, Option<String>>(1)?,
            "revision": row.get::<_, u64>(2)?,
        })))
    }).map_err(internal)?.collect::<rusqlite::Result<serde_json::Map<_, _>>>().map_err(internal)?;
    Ok(HttpResponse::Ok().json(records))
}

#[derive(Deserialize)]
pub struct Record {
    value: Option<String>,
    revision: u32,
}

pub async fn save(db: Db, Account(user): Account, key: web::Path<String>, body: web::Json<Record>) -> Response {
    if !RECORD_KEYS.contains(&key.as_str()) {
        return Err(error::ErrorNotFound("Unknown learning record"));
    }
    let mut connection = db.lock().map_err(internal)?;
    let transaction = connection.transaction().map_err(internal)?;
    let current: Option<(Option<String>, u32)> = transaction.query_row(
        "SELECT value, revision FROM learning_records WHERE user_id = ?1 AND key = ?2",
        params![user, key.as_str()], |row| Ok((row.get(0)?, row.get(1)?)),
    ).optional().map_err(internal)?;
    let revision = current.as_ref().map_or(0, |(_, revision)| *revision);
    if current.as_ref().is_some_and(|(value, _)| *value == body.value) {
        return Ok(HttpResponse::Ok().json(json!({"revision": revision})));
    }
    if revision != body.revision {
        return Err(error::ErrorConflict("This record changed on another device."));
    }
    let next = revision.checked_add(1).ok_or_else(|| internal("Learning record revision exhausted"))?;
    transaction.execute(
        "INSERT INTO learning_records (user_id, key, value, revision) VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, revision = excluded.revision",
        params![user, key.as_str(), body.value, next],
    ).map_err(internal)?;
    transaction.commit().map_err(internal)?;
    Ok(HttpResponse::Ok().json(json!({"revision": next})))
}

#[cfg(test)]
mod tests {
    use super::*;
    use actix_web::{App, test};
    use std::sync::Mutex;

    #[actix_web::test]
    async fn serves_seeded_materials_from_database() {
        let connection = Connection::open_in_memory().unwrap();
        crate::initialize(&connection).unwrap();
        connection.execute(
            "UPDATE materials SET content = CAST('[1]' AS BLOB) WHERE name = 'math-plans'", [],
        ).unwrap();
        crate::initialize(&connection).unwrap();
        let app = test::init_service(
            App::new().app_data(web::Data::new(Mutex::new(connection))).configure(crate::routes),
        ).await;
        let request = test::TestRequest::get().uri("/materials/math-plans").to_request();
        let plans: serde_json::Value = test::call_and_read_body_json(&app, request).await;
        assert_eq!(plans, json!([1]));
        let request = test::TestRequest::get().uri("/materials/english-lessons").to_request();
        let lessons: Vec<serde_json::Value> = test::call_and_read_body_json(&app, request).await;
        assert_eq!(lessons.len(), 44);
        let request = test::TestRequest::get().uri("/english-voice.flac").to_request();
        let audio = test::call_and_read_body(&app, request).await;
        assert!(audio.starts_with(b"fLaC"));
    }
}
