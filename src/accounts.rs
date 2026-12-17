use super::{Db, Response, internal};
use actix_web::cookie::{Cookie, SameSite, time::Duration};
use actix_web::{FromRequest, HttpRequest, HttpResponse, dev::Payload, error, web};
use openssl::{hash::MessageDigest, memcmp, pkcs5, sha::sha256};
use rusqlite::{Connection, OptionalExtension, params};
use serde::Deserialize;
use serde_json::json;
use std::future::{Ready, ready};

const COOKIE: &str = "kidsgarden_session";
const SESSION_DAYS: i64 = 30;
const PASSWORD_ROUNDS: usize = 600_000;

pub struct Account(pub i64);

impl FromRequest for Account {
    type Error = actix_web::Error;
    type Future = Ready<Result<Self, Self::Error>>;

    fn from_request(request: &HttpRequest, _: &mut Payload) -> Self::Future {
        ready(authenticate(request, true).map(|(id, _)| Account(id)))
    }
}

fn authenticate(request: &HttpRequest, check_expected: bool) -> Result<(i64, String), actix_web::Error> {
    let unauthorized = || error::ErrorUnauthorized("Sign in to continue");
    let cookie = request.cookie(COOKIE).ok_or_else(unauthorized)?;
    let token = cookie.value();
    if token.len() != 64 || !token.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Err(unauthorized());
    }
    let db = request.app_data::<Db>().ok_or_else(|| internal("Database missing"))?;
    let connection = db.lock().map_err(internal)?;
    let account: (i64, String) = connection.query_row(
        "SELECT users.id, username FROM users JOIN logins ON users.id = logins.user_id
         WHERE token_hash = ?1 AND expires > unixepoch()",
        [sha256(token.as_bytes()).as_slice()],
        |row| Ok((row.get(0)?, row.get(1)?)),
    ).optional().map_err(internal)?.ok_or_else(unauthorized)?;
    if check_expected && let Some(expected) = request.headers().get("X-Kidsgarden-Account")
        && expected.to_str().ok().and_then(|value| value.parse::<i64>().ok()) != Some(account.0) {
        return Err(unauthorized());
    }
    Ok(account)
}

pub async fn current(request: HttpRequest) -> Response {
    let (id, username) = authenticate(&request, false)?;
    Ok(HttpResponse::Ok().json(json!({"id": id, "username": username})))
}

#[derive(Deserialize)]
pub struct Credentials {
    username: String,
    password: String,
}

fn password_hash(password: &str, salt: &[u8]) -> Result<[u8; 32], openssl::error::ErrorStack> {
    let mut hash = [0; 32];
    pkcs5::pbkdf2_hmac(password.as_bytes(), salt, PASSWORD_ROUNDS, MessageDigest::sha256(), &mut hash)?;
    Ok(hash)
}

fn normalize_username(username: &str) -> Option<String> {
    let username = username.trim();
    ((3..=32).contains(&username.len()) &&
        username.bytes().all(|byte| byte.is_ascii_alphanumeric() || byte == b'_' || byte == b'-'))
        .then(|| username.to_ascii_lowercase())
}

fn session_cookie(request: &HttpRequest, token: String, age: i64) -> Cookie<'static> {
    Cookie::build(COOKIE, token)
        .path("/")
        .http_only(true)
        .same_site(SameSite::Strict)
        .secure(request.connection_info().scheme() == "https")
        .max_age(Duration::days(age))
        .finish()
}

fn create_login(connection: &Connection, id: i64) -> rusqlite::Result<String> {
    let token: String = rand::random::<[u8; 32]>().iter().map(|byte| format!("{byte:02x}")).collect();
    connection.execute("DELETE FROM logins WHERE expires <= unixepoch()", [])?;
    connection.execute(
        "INSERT INTO logins (token_hash, user_id, expires) VALUES (?1, ?2, unixepoch() + ?3)",
        params![sha256(token.as_bytes()).as_slice(), id, SESSION_DAYS * 86400],
    )?;
    Ok(token)
}

pub async fn register(db: Db, request: HttpRequest, body: web::Json<Credentials>) -> Response {
    let username = normalize_username(&body.username).ok_or_else(|| {
        error::ErrorBadRequest("Use 3–32 letters, numbers, hyphens, or underscores for the username.")
    })?;
    if body.password.chars().count() < 8 || body.password.len() > 256 {
        return Err(error::ErrorBadRequest("Use a password of at least 8 characters and at most 256 bytes."));
    }
    let password = body.into_inner().password;
    let salt = rand::random::<[u8; 16]>();
    let hash = web::block(move || password_hash(&password, &salt)).await.map_err(internal)?.map_err(internal)?;
    let mut connection = db.lock().map_err(internal)?;
    let transaction = connection.transaction().map_err(internal)?;
    let inserted = transaction.execute(
        "INSERT INTO users (username, salt, password_hash) VALUES (?1, ?2, ?3)
         ON CONFLICT(username) DO NOTHING",
        params![username, salt.as_slice(), hash.as_slice()],
    ).map_err(internal)?;
    if inserted == 0 {
        return Err(error::ErrorConflict("That username is already taken."));
    }
    let id = transaction.last_insert_rowid();
    transaction.execute("INSERT INTO progress VALUES (?1, 1)", [id]).map_err(internal)?;
    transaction.execute("INSERT INTO wrong_book_settings VALUES (?1, 3)", [id]).map_err(internal)?;
    let token = create_login(&transaction, id).map_err(internal)?;
    transaction.commit().map_err(internal)?;
    Ok(HttpResponse::Created().cookie(session_cookie(&request, token, SESSION_DAYS))
        .json(json!({"id": id, "username": username})))
}

pub async fn login(db: Db, request: HttpRequest, body: web::Json<Credentials>) -> Response {
    let invalid = || error::ErrorUnauthorized("The username or password is incorrect.");
    let username = normalize_username(&body.username).ok_or_else(invalid)?;
    if body.password.len() > 256 {
        return Err(invalid());
    }
    let identity = {
        let connection = db.lock().map_err(internal)?;
        connection.query_row(
            "SELECT id, salt, password_hash FROM users WHERE username = ?1", [&username],
            |row| Ok((row.get::<_, i64>(0)?, row.get::<_, Vec<u8>>(1)?, row.get::<_, Vec<u8>>(2)?)),
        ).optional().map_err(internal)?
    };
    let password = body.into_inner().password;
    let (id, salt, expected) = identity.unwrap_or_else(|| (0, vec![0; 16], vec![0; 32]));
    let valid = web::block(move || {
        let actual = password_hash(&password, &salt)?;
        Ok::<_, openssl::error::ErrorStack>(expected.len() == actual.len() && memcmp::eq(&expected, &actual))
    }).await.map_err(internal)?.map_err(internal)?;
    if id == 0 || !valid {
        return Err(invalid());
    }
    let connection = db.lock().map_err(internal)?;
    let token = create_login(&connection, id).map_err(internal)?;
    Ok(HttpResponse::Ok().cookie(session_cookie(&request, token, SESSION_DAYS))
        .json(json!({"id": id, "username": username})))
}

pub async fn logout(db: Db, _: Account, request: HttpRequest) -> Response {
    if !request.headers().contains_key("X-Kidsgarden-Account") {
        return Err(error::ErrorForbidden("Account header required"));
    }
    let cookie = request.cookie(COOKIE).ok_or_else(|| error::ErrorUnauthorized("Sign in to continue"))?;
    db.lock().map_err(internal)?.execute(
        "DELETE FROM logins WHERE token_hash = ?1", [sha256(cookie.value().as_bytes()).as_slice()],
    ).map_err(internal)?;
    Ok(HttpResponse::NoContent().cookie(session_cookie(&request, String::new(), 0)).finish())
}

pub fn claim_legacy(connection: &mut Connection, username: &str) -> Result<(), Box<dyn std::error::Error>> {
    let username = normalize_username(username).ok_or("Invalid username")?;
    let transaction = connection.transaction()?;
    let id: i64 = transaction.query_row("SELECT id FROM users WHERE username = ?1", [username], |row| row.get(0))
        .optional()?.ok_or("Create the account before transferring records")?;
    let has_records: bool = transaction.query_row(
        "SELECT EXISTS(SELECT 1 FROM sessions WHERE user_id = ?1)
             OR EXISTS(SELECT 1 FROM wrong_book WHERE user_id = ?1)", [id], |row| row.get(0),
    )?;
    if has_records {
        return Err("Transfer requires an account with no math rounds or Wrong Book entries".into());
    }
    let transferred = transaction.execute(
        "UPDATE progress SET level = (SELECT level FROM progress WHERE id = 0)
         WHERE id = ?1 AND EXISTS(SELECT 1 FROM progress WHERE id = 0)", [id],
    )?;
    if transferred == 0 {
        return Err("No unclaimed legacy math records were found".into());
    }
    transaction.execute(
        "UPDATE wrong_book_settings SET target = (SELECT target FROM wrong_book_settings WHERE id = 0) WHERE id = ?1",
        [id],
    )?;
    transaction.execute("UPDATE sessions SET user_id = ?1 WHERE user_id = 0", [id])?;
    transaction.execute("UPDATE wrong_book SET user_id = ?1 WHERE user_id = 0", [id])?;
    transaction.execute_batch("DELETE FROM progress WHERE id = 0; DELETE FROM wrong_book_settings WHERE id = 0;")?;
    transaction.commit()?;
    Ok(())
}

#[cfg(test)]
pub fn test_cookie(connection: &Connection, id: i64) -> String {
    format!("{COOKIE}={}", create_login(connection, id).unwrap())
}

#[cfg(test)]
pub fn test_user(connection: &Connection, id: i64) {
    connection.execute(
        "INSERT INTO users VALUES (?1, ?2, zeroblob(16), zeroblob(32))",
        params![id, format!("tester{id}")],
    ).unwrap();
    connection.execute("INSERT INTO progress VALUES (?1, 1)", [id]).unwrap();
    connection.execute("INSERT INTO wrong_book_settings VALUES (?1, 3)", [id]).unwrap();
}

#[cfg(test)]
mod tests {
    use super::*;
    use actix_web::{App, test};
    use serde_json::Value;
    use std::sync::Mutex;

    #[actix_web::test]
    async fn accounts_isolate_records_and_logout_revokes_session() {
        let connection = Connection::open_in_memory().unwrap();
        crate::initialize(&connection).unwrap();
        let app = test::init_service(
            App::new().app_data(web::Data::new(Mutex::new(connection)))
                .app_data(web::JsonConfig::default().limit(1024)).configure(crate::routes),
        ).await;

        let credentials = json!({"username": "Learner1", "password": "sample-password"});
        let request = test::TestRequest::post().uri("/api/account/register").set_json(&credentials);
        let registered = test::call_service(&app, request.to_request()).await;
        assert_eq!(registered.status(), 201);
        let first = registered.response().cookies().next().unwrap().into_owned();
        assert!(first.http_only().unwrap());
        assert_eq!(first.same_site(), Some(SameSite::Strict));
        let identity: Value = test::read_body_json(registered).await;
        assert_eq!(identity["username"], "learner1");

        let request = test::TestRequest::post().uri("/api/account/register")
            .set_json(json!({"username": "learner2", "password": "sample-password"}));
        let registered = test::call_service(&app, request.to_request()).await;
        assert_eq!(registered.status(), 201);
        let second = registered.response().cookies().next().unwrap().into_owned();

        let request = test::TestRequest::post().uri("/api/start").set_json(json!({"count": 1}));
        assert_eq!(test::call_service(&app, request.to_request()).await.status(), 401);
        let request = test::TestRequest::post().uri("/api/start").cookie(first.clone())
            .set_json(json!({"count": 1}));
        let started: Value = test::call_and_read_body_json(&app, request.to_request()).await;
        let answer = format!("/api/answer/{}", started["id"].as_i64().unwrap());
        let request = test::TestRequest::post().uri(&answer).cookie(second.clone())
            .set_json(json!({"index": 0, "value": 99}));
        assert_eq!(test::call_service(&app, request.to_request()).await.status(), 404);
        let request = test::TestRequest::post().uri(&answer).cookie(first.clone())
            .set_json(json!({"index": 0, "value": 99}));
        assert!(test::call_service(&app, request.to_request()).await.status().is_success());
        for (cookie, rounds, misses) in [(&first, 1, 1), (&second, 0, 0)] {
            let request = test::TestRequest::get().uri("/api/stats").cookie(cookie.clone());
            let stats: Value = test::call_and_read_body_json(&app, request.to_request()).await;
            assert_eq!(stats["rounds"], rounds);
            let request = test::TestRequest::get().uri("/api/wrong-book").cookie(cookie.clone());
            let book: Value = test::call_and_read_body_json(&app, request.to_request()).await;
            assert_eq!(book["items"].as_array().unwrap().len(), misses);
        }

        let request = test::TestRequest::put().uri("/api/records/englishGarden.activity.v1")
            .cookie(first.clone()).set_json(json!({"value": "x".repeat(2048), "revision": 0}));
        assert!(test::call_service(&app, request.to_request()).await.status().is_success());

        let uri = "/api/records/language";
        let request = test::TestRequest::put().uri(uri).cookie(first.clone())
            .set_json(json!({"value": "zh-CN", "revision": 0}));
        assert!(test::call_service(&app, request.to_request()).await.status().is_success());
        let request = test::TestRequest::put().uri(uri).cookie(first.clone())
            .set_json(json!({"value": "en", "revision": 0}));
        assert_eq!(test::call_service(&app, request.to_request()).await.status(), 409);
        let request = test::TestRequest::get().uri("/api/records").cookie(second.clone());
        let records: Value = test::call_and_read_body_json(&app, request.to_request()).await;
        assert_eq!(records, json!({}));
        let request = test::TestRequest::get().uri("/api/records").cookie(second)
            .insert_header(("X-Kidsgarden-Account", identity["id"].as_i64().unwrap().to_string()));
        assert_eq!(test::call_service(&app, request.to_request()).await.status(), 401);

        let request = test::TestRequest::post().uri("/api/account/logout").cookie(first.clone())
            .insert_header(("X-Kidsgarden-Account", identity["id"].as_i64().unwrap().to_string()));
        assert_eq!(test::call_service(&app, request.to_request()).await.status(), 204);
        let request = test::TestRequest::get().uri("/api/account").cookie(first);
        assert_eq!(test::call_service(&app, request.to_request()).await.status(), 401);

        let request = test::TestRequest::post().uri("/api/account/login").set_json(&credentials);
        let logged_in = test::call_service(&app, request.to_request()).await;
        assert_eq!(logged_in.status(), 200);
        let cookie = logged_in.response().cookies().next().unwrap().into_owned();
        let request = test::TestRequest::get().uri("/api/records").cookie(cookie);
        let records: Value = test::call_and_read_body_json(&app, request.to_request()).await;
        assert_eq!(records["language"]["value"], "zh-CN");
    }
}
