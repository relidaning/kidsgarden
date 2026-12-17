use actix_web::body::MessageBody;
use actix_web::dev::{Service, ServiceRequest, ServiceResponse};
use std::collections::BTreeMap;
use std::fs::{self, OpenOptions};
use std::io::{self, BufRead, Write};
use std::path::{Path, PathBuf};
use std::time::Instant;
use time::{OffsetDateTime, format_description::well_known::Rfc3339};

fn directory() -> PathBuf {
    std::env::var_os("KIDSGARDEN_LOG_DIR").map(PathBuf::from)
        .unwrap_or_else(|| Path::new(env!("CARGO_MANIFEST_DIR")).join("logs"))
}

fn append(line: &str) -> io::Result<()> {
    let now = OffsetDateTime::now_utc();
    let timestamp = now.format(&Rfc3339).map_err(io::Error::other)?;
    let directory = directory();
    fs::create_dir_all(&directory)?;
    OpenOptions::new().create(true).append(true)
        .open(directory.join(format!("{}.log", &timestamp[..10])))?
        .write_all(format!("{timestamp}\t{line}\n").as_bytes())
}

pub fn diagnostic(severity: &str, message: &str) {
    if let Err(err) = append(&format!("{severity}\t{}", message.replace(['\n', '\r', '\t'], " "))) {
        eprintln!("Logging failed: {err}");
    }
    eprintln!("{severity} {message}");
}

pub fn request<S, B>(request: ServiceRequest, service: &S) -> impl Future<Output = Result<ServiceResponse<B>, actix_web::Error>> + use<S, B>
where
    S: Service<ServiceRequest, Response = ServiceResponse<B>, Error = actix_web::Error>,
    B: MessageBody,
{
    let start = Instant::now();
    let method = request.method().clone();
    let response = service.call(request);
    async move {
        let response = response.await;
        let (status, route) = match &response {
            Ok(response) => (response.status(), response.request().match_pattern()),
            Err(err) => (err.as_response_error().status_code(), None),
        };
        if let Err(err) = append(&format!("REQUEST\t{method}\t{}\t{}\t{}",
            route.as_deref().unwrap_or("-"), status.as_u16(), start.elapsed().as_millis())) {
            eprintln!("Logging failed: {err}");
        }
        response
    }
}

pub fn report() -> io::Result<()> {
    let directory = directory();
    let today = OffsetDateTime::now_utc().date();
    println!("kidsgarden request volume and latency (UTC, last seven days)");
    println!("Day         Requests  Avg req/s  4xx/5xx     p50 ms    p95 ms");
    let mut daily = BTreeMap::new();
    for days_ago in (0..7).rev() {
        let date = today - time::Duration::days(days_ago);
        let file = match fs::File::open(directory.join(format!("{date}.log"))) {
            Ok(file) => file,
            Err(err) if err.kind() == io::ErrorKind::NotFound => continue,
            Err(err) => return Err(err),
        };
        let mut durations = Vec::new();
        let mut errors = 0;
        for line in io::BufReader::new(file).lines() {
            let line = line?;
            let fields: Vec<_> = line.split('\t').collect();
            if let [_, "REQUEST", _, _, status, duration] = fields.as_slice()
                && let (Ok(status), Ok(duration)) = (status.parse::<u16>(), duration.parse::<u64>()) {
                errors += usize::from(status >= 400);
                durations.push(duration);
            }
        }
        if !durations.is_empty() {
            daily.insert(date, (durations, errors));
        }
    }
    let max = daily.values().map(|(times, _)| times.len()).max().unwrap_or(0);
    if max == 0 {
        println!("No request observations.");
    }
    for (date, (mut times, errors)) in daily {
        times.sort_unstable();
        let count = times.len();
        let seconds = if date == today {
            let now = OffsetDateTime::now_utc().time();
            (u32::from(now.hour()) * 3600 + u32::from(now.minute()) * 60 + u32::from(now.second())).max(1)
        } else { 86400 };
        let bar = "█".repeat((count * 24).div_ceil(max));
        println!("{date}  {count:>8}  {:>9.3}  {:>8.1}%  {:>9}  {:>8}  {bar}",
            count as f64 / f64::from(seconds), errors as f64 * 100.0 / count as f64,
            times[(count * 50).div_ceil(100) - 1], times[(count * 95).div_ceil(100) - 1]);
    }
    Ok(())
}
