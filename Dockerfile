ARG BUILD_ENV=build-base
ARG RUNTIME_ENV=runtime-base

FROM rust:bookworm AS build-base
RUN apt-get update && apt-get install -y --no-install-recommends pkg-config libssl-dev \
    && rm -rf /var/lib/apt/lists/*

FROM ${BUILD_ENV} AS build
WORKDIR /build
COPY Cargo.toml Cargo.lock ./
COPY src/ src/
COPY web/ web/
COPY db/ db/
# Force Cargo to rebuild the binary when Docker invalidates this layer, even
# when the copied files are older than the cached build artifacts.
RUN --mount=type=cache,id=kidsgarden-cargo-registry,target=/usr/local/cargo/registry,sharing=locked \
    --mount=type=cache,id=kidsgarden-cargo-target,target=/build/target,sharing=locked \
    set -e; \
    set -- \
        --config 'source.crates-io.replace-with="rsproxy-sparse"' \
        --config 'source.rsproxy-sparse.registry="sparse+https://rsproxy.cn/index/"'; \
    host="$(rustc -vV | sed -n 's/^host: //p')"; \
    cargo fetch --locked --offline --target "$host" "$@" || cargo fetch --locked --target "$host" "$@"; \
    touch src/main.rs; \
    cargo build --release --locked --offline "$@"; \
    install -Dm755 target/release/kidsgarden /out/kidsgarden

FROM debian:bookworm-slim AS runtime-base
RUN apt-get update && apt-get install -y --no-install-recommends libssl3 \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 kidsgarden \
    && useradd --uid 10001 --gid kidsgarden --no-create-home kidsgarden \
    && install -d -o kidsgarden -g kidsgarden /data /logs
FROM ${RUNTIME_ENV} AS app
COPY --from=build /out/kidsgarden /usr/local/bin/kidsgarden
USER kidsgarden
ENV MATH_DB=/data/practice.sqlite3 KIDSGARDEN_LOG_DIR=/logs
EXPOSE 3010
ENTRYPOINT ["/usr/local/bin/kidsgarden"]
