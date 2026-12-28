pub mod auth;
pub mod config;
pub mod error;
pub mod rate_limit;
pub mod routes;
pub mod voice;

use std::{sync::Arc, time::Duration};

use axum::{
    extract::DefaultBodyLimit,
    http::Request,
    routing::{get, post},
    Router,
};
use sqlx::PgPool;
use tower_http::{
    request_id::{MakeRequestUuid, PropagateRequestIdLayer, SetRequestIdLayer},
    timeout::TimeoutLayer,
    trace::TraceLayer,
};

use crate::{config::SttConfig, rate_limit::RateLimiter};

const MAX_AUDIO_BYTES: usize = 5 * 1024 * 1024;

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub session_ttl_hours: i64,
    pub rate_limiter: Arc<RateLimiter>,
    pub assistant_limiter: Arc<RateLimiter>,
    pub trust_proxy: bool,
    pub stt: Option<SttConfig>,
    pub http: reqwest::Client,
}

pub fn build_app(db: PgPool, session_ttl_hours: i64, auth_rate_limit_per_min: usize) -> Router {
    build_app_with(db, session_ttl_hours, auth_rate_limit_per_min, false, None)
}

pub fn build_app_with(
    db: PgPool,
    session_ttl_hours: i64,
    auth_rate_limit_per_min: usize,
    trust_proxy: bool,
    stt: Option<SttConfig>,
) -> Router {
    let minute = Duration::from_secs(60);
    let state = AppState {
        db,
        session_ttl_hours,
        rate_limiter: Arc::new(RateLimiter::new(auth_rate_limit_per_min, minute)),
        assistant_limiter: Arc::new(RateLimiter::new(30, minute)),
        trust_proxy,
        stt,
        http: reqwest::Client::builder()
            .timeout(Duration::from_secs(20))
            .build()
            .unwrap_or_default(),
    };

    // Yalnızca yöntem ve yol loglanır; gövde ve başlıklar asla.
    let trace = TraceLayer::new_for_http().make_span_with(|req: &Request<_>| {
        tracing::info_span!(
            "http",
            method = %req.method(),
            path = %req.uri().path(),
            request_id = ?req.headers().get("x-request-id"),
        )
    });

    let voice =
        post(routes::assistant::voice_command).layer(DefaultBodyLimit::max(MAX_AUDIO_BYTES));

    Router::new()
        .route("/health", get(routes::health::health_check))
        .route("/v1/accounts", post(routes::accounts::create_account))
        .route(
            "/v1/sessions",
            post(routes::accounts::create_session).delete(routes::accounts::delete_session),
        )
        .route(
            "/v1/assistant/command",
            post(routes::assistant::text_command),
        )
        .route("/v1/assistant/voice", voice)
        .with_state(state)
        .layer(TimeoutLayer::with_status_code(
            axum::http::StatusCode::REQUEST_TIMEOUT,
            Duration::from_secs(30),
        ))
        .layer(trace)
        .layer(PropagateRequestIdLayer::x_request_id())
        .layer(SetRequestIdLayer::x_request_id(MakeRequestUuid))
}
