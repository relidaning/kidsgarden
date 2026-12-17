CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    salt BLOB NOT NULL,
    password_hash BLOB NOT NULL
);
CREATE TABLE logins (
    token_hash BLOB PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires INTEGER NOT NULL
);
CREATE INDEX logins_expires ON logins(expires);

ALTER TABLE sessions ADD COLUMN user_id INTEGER NOT NULL DEFAULT 0;
CREATE INDEX sessions_user_completed ON sessions(user_id, completed DESC, id DESC);
UPDATE progress SET id = 0 WHERE id = 1;
UPDATE wrong_book_settings SET id = 0 WHERE id = 1;
ALTER TABLE wrong_book RENAME TO legacy_wrong_book;
CREATE TABLE wrong_book (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt TEXT NOT NULL, expected INTEGER NOT NULL,
    streak INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 0,
    user_id INTEGER NOT NULL DEFAULT 0,
    UNIQUE(user_id, prompt)
);
INSERT INTO wrong_book (id, prompt, expected, streak, revision)
    SELECT id, prompt, expected, streak, revision FROM legacy_wrong_book;
DROP TABLE legacy_wrong_book;

CREATE TABLE learning_records (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    key TEXT NOT NULL,
    value TEXT,
    revision INTEGER NOT NULL,
    PRIMARY KEY (user_id, key)
);
CREATE TABLE materials (
    name TEXT PRIMARY KEY,
    content_type TEXT NOT NULL,
    content BLOB NOT NULL,
    seed_hash BLOB NOT NULL
);
PRAGMA user_version = 2;
