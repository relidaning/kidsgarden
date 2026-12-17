# kidsgarden

A Rust web app for mental arithmetic practice and beginner English lessons, with an English and Simplified Chinese interface.

## Run locally

```sh
cargo run --release
```

Open http://localhost:3010 and choose **Create an account**. Sign in with the same username and password on other devices to continue learning. The default listen address is `0.0.0.0:3010`. Set `KIDSGARDEN_BIND` to change it. Use HTTPS when accessing the app across a network so passwords and sessions are encrypted in transit.

In Settings, choose 1–100 questions per round, a language, and either a fixed difficulty or Automatic. A round at the current progression level advances Automatic difficulty when it contains at least five questions and scores 80% or higher. Level 3 uses two addition or subtraction steps with values below 20. Each question has a mobile numeric input and shows feedback before moving on.

Statistics include a seven-day activity chart (UTC) and accuracy by operation. Charts and answer-by-answer logs cover completed rounds. Each account has its own records, Wrong Book, and preferences.

## Database and upgrades

The Rust server uses SQLite for accounts, sessions, shared lesson materials, and learner records. It seeds lesson content, pronunciation audio, and clip timings from `db/` on startup. The default database is `practice.sqlite3` in the project directory. Set `KIDSGARDEN_DB` to select another file. The previous `MATH_DB` setting still works and has lower precedence.

On upgrade, existing shared math rounds, difficulty progress, and Wrong Book data stay in the database. Create the receiving account, then run the command below against the same database before starting any math rounds in that account. The transfer can be run once. Reload the app afterward.

```sh
cargo run --release -- claim-legacy USERNAME
```

To bring over English lesson progress, bookmarks, and other browser-saved learning records, select **Import learning records from this browser** while creating the receiving account in the old browser. An imported math round can resume once its server records have been transferred to that account.

## Run with Docker Compose

```sh
mkdir -p logs
sudo chown 10001:10001 logs
docker compose up --build -d --remove-orphans
```

Open http://localhost:3010. Compose stores the SQLite database in the `practice-data` volume, which persists across restarts and container rebuilds. This setup uses its own database, including any data already in that Compose project's volume. To transfer records from an earlier version, use `docker compose exec kidsgarden kidsgarden claim-legacy USERNAME`. If a local copy is already running on port 3010, stop it before starting Compose.

### Reuse local build images on a slow connection

Prepare the Rust and Debian images once on the server using Docker's default builder.

```sh
docker build --target build-base -t kidsgarden-build-base:local .
docker build --target runtime-base -t kidsgarden-runtime-base:local .
```

You can also prepare them on a machine with a faster connection and the same CPU architecture, transfer them with `docker save` and `docker load`, and keep them on the server. Set these values in the deployment checkout's Compose `.env` file.

```dotenv
KIDSGARDEN_BUILD_ENV=kidsgarden-build-base:local
KIDSGARDEN_RUNTIME_ENV=kidsgarden-runtime-base:local
```

Subsequent `docker compose up -d --build kidsgarden` runs reuse the local images and the builder's Cargo cache. Cargo uses RSProxy only when a locked dependency is missing from the cache. Keep the local images and build cache between deployments. Rebuild the two base images when you want to refresh Rust or Debian packages.

## Deploy automatically on push

The GitHub Actions workflow connects over SSH after each push to `master`. It pulls the latest `master` in the existing checkout and builds and starts `kidsgarden` on the server with Docker Compose.

Use an SSH account that can pull from `origin` without prompting and run Docker Compose in the existing deployment checkout. Add a dedicated deployment key's public half to that account's `~/.ssh/authorized_keys`. The server must be reachable over SSH from the GitHub-hosted runner.

Add these repository secrets under **Settings → Secrets and variables → Actions**.

| Secret | Value |
| --- | --- |
| `DEPLOY_HOST` | Server hostname or IP address |
| `DEPLOY_USER` | SSH account on the server |
| `DEPLOY_PATH` | Absolute path to the existing Compose checkout on `master` |
| `DEPLOY_SSH_KEY` | Private half of the deployment key, usable without a passphrase |
| `DEPLOY_KNOWN_HOSTS` | Verified SSH host key entry for the server, including `[host]:port` for a custom port |

If SSH uses a custom port, add `DEPLOY_PORT` as an Actions repository variable. The first push with the workflow triggers a deploy. You can also run **Deploy kidsgarden** from the Actions tab on `master`.

## Install as an app

Open kidsgarden using HTTPS or on localhost. Use **Install app** when the browser offers it. On iPhone or iPad, use Safari's **Share → Add to Home Screen**. To install from another device on your network, serve the app through an HTTPS reverse proxy with a certificate the device trusts.

Opening the app or signing in requires a connection. In an open English lesson, cached pronunciation audio remains available when the connection drops. Pending changes sync when the connection returns while the page stays open.

## Wrong Book

Missed problems from regular practice are saved automatically, including misses from earlier practice data. Open **Wrong Book** from the practice home screen. Each review pass shows every saved problem once. Answer a problem correctly in three consecutive passes to clear it. Another miss resets its streak. Change the target from 1 to 20 in **Settings**. The new target applies on the next correct review. The book, streaks, and target follow the signed-in account.

## English Learning

Open **English Learning** on the home page and tap **Start here** for the A–D lesson. Each lesson has a 30-minute plan with a five-minute warm-up, ten minutes of listening and picture cards, ten minutes of speaking and practice, and a five-minute check. A study clock starts at 30 minutes and pauses when the learner leaves the session or hides the page. The phases have suggested times and the learner can move through them at her own pace. The 44 lessons cover uppercase and lowercase A–Z, short vowel word families and letter pairs, everyday vocabulary and actions, and simple sentences for daily situations. Switch the app language in **Settings** for Simplified Chinese directions and meanings.

The Practice tab opens the home page. The Math Learning and English Learning cards resume an unfinished round or lesson after its bookmark syncs to the account. English lesson completion also follows the account. On supported browsers, **Record my voice** lets a learner record up to 12 seconds and listen back. The browser keeps the clip in memory until the learner changes cards, leaves English Learning, or records again. Microphone recording requires permission and HTTPS or localhost. Listening, saying words aloud, and doing the checks also work without microphone access.

Pronunciation clips use the [Kokoro American English voice](https://huggingface.co/hexgrad/Kokoro-82M), with explicit phonemes for letter names and a slower replay option. The clips use lossless audio with cleaned clip starts and are bundled for offline playback.

Completed English checks appear under **Log** and **Stats**, with scores based on the first answer to each question. A missed answer adds the question to **Wrong Book**. Review it once per pass and reach the configured correct-answer streak to clear it. English check history and mistakes sync to the account alongside lesson completion. Lesson completions from before check logging was added still count toward course progress.

Warm-ups prioritize prior mistakes and review items whose practice interval has elapsed. Correct first answers space review out, and a miss brings the item back sooner. The home cards offer **Start new round** when there is an unfinished session.

## Math Learning

A new 30-minute session starts with a five-minute warm-up, including relevant Wrong Book problems when available. It continues with ten minutes of worked examples, ten minutes of guided exercises with hints, and a five-minute test slot. Levels 5 and 6 teach multiplication with equal groups and division by sharing and checking with multiplication. Level 5 uses facts through 5 and Level 6 uses facts through 10. The test uses the same level as the lesson.

## Server logs

The server appends request status and duration plus diagnostic messages to `logs/YYYY-MM-DD.log` in UTC. Set `KIDSGARDEN_LOG_DIR` to override the directory. Compose mounts the host's `logs/` directory at `/logs`.

Run `cargo run --release -- report` locally or `docker compose exec kidsgarden kidsgarden report` in Compose for a seven-day request volume chart, average requests per second, error rate, and p50/p95 latency. The request-rate denominator is the full UTC day for past dates and elapsed UTC time for today.
