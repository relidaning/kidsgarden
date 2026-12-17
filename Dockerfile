FROM rust:bookworm AS build
WORKDIR /build
COPY Cargo.toml Cargo.lock ./
COPY src/ src/
COPY web/ web/
COPY db/ db/
RUN apt-get update && apt-get install -y --no-install-recommends pkg-config libssl-dev \
    && cargo build --release --locked \
        --config 'source.crates-io.replace-with="rsproxy-sparse"' \
        --config 'source.rsproxy-sparse.registry="sparse+https://rsproxy.cn/index/"'

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends libssl3 \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 kidsgarden \
    && useradd --uid 10001 --gid kidsgarden --no-create-home kidsgarden \
    && install -d -o kidsgarden -g kidsgarden /data /logs
COPY --from=build /build/target/release/kidsgarden /usr/local/bin/kidsgarden
USER kidsgarden
ENV MATH_DB=/data/practice.sqlite3 KIDSGARDEN_LOG_DIR=/logs
EXPOSE 3010
ENTRYPOINT ["/usr/local/bin/kidsgarden"]
