use std::{net::SocketAddr, sync::OnceLock};

use argon2::{
    password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};
use axum::{
    extract::{ConnectInfo, State},
    http::{HeaderMap, StatusCode},
    Json,
};
use chrono::{Duration, Utc};
use rand::RngCore;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use uuid::Uuid;

use crate::{auth::Session, error::ApiError, AppState};

#[derive(Deserialize)]
pub struct RegisterRequest {
    pub email: String,
    pub password: String,
}

#[derive(Serialize)]
pub struct AccountResponse {
    pub account_id: Uuid,
    pub created_at: chrono::DateTime<Utc>,
}

#[derive(Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
}

#[derive(Serialize)]
pub struct SessionResponse {
    pub account_id: Uuid,
    pub token: String,
    pub expires_at: chrono::DateTime<Utc>,
}

/// X-Forwarded-For istemci tarafından uydurulabilir; yalnızca TRUST_PROXY=true iken
/// ve proxy'nin eklediği SON değer kullanılır.
fn client_key(
    headers: &HeaderMap,
    addr: Option<ConnectInfo<SocketAddr>>,
    trust_proxy: bool,
) -> String {
    if trust_proxy {
        if let Some(fwd) = headers.get("x-forwarded-for").and_then(|v| v.to_str().ok()) {
            if let Some(last) = fwd.rsplit(',').next() {
                return last.trim().to_string();
            }
        }
    }
    addr.map(|a| a.0.ip().to_string())
        .unwrap_or_else(|| "unknown".to_string())
}

fn normalize_email(raw: &str) -> Result<String, ApiError> {
    let trimmed = raw.trim().to_lowercase();
    if trimmed.len() < 5 || !trimmed.contains('@') || !trimmed.contains('.') {
        return Err(ApiError::BadRequest(
            "Geçerli bir e-posta adresi gir.".into(),
        ));
    }
    Ok(trimmed)
}

fn validate_password(password: &str) -> Result<(), ApiError> {
    if password.chars().count() < 8 || password.len() > 128 {
        return Err(ApiError::BadRequest("Şifre 8-128 karakter olmalı.".into()));
    }
    Ok(())
}

pub(crate) fn hash_token(token: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(token.as_bytes());
    hex::encode(hasher.finalize())
}

fn generate_session_token() -> String {
    let mut bytes = [0u8; 32];
    OsRng.fill_bytes(&mut bytes);
    hex::encode(bytes)
}

fn hash_password(password: &str) -> Result<String, ApiError> {
    let salt = SaltString::generate(&mut OsRng);
    Argon2::default()
        .hash_password(password.as_bytes(), &salt)
        .map(|h| h.to_string())
        .map_err(|_| ApiError::Internal)
}

fn verify_password(password: &str, stored: Option<String>) -> Result<bool, ApiError> {
    static DUMMY: OnceLock<String> = OnceLock::new();
    let exists = stored.is_some();
    let stored = match stored {
        Some(s) => s,
        None => DUMMY
            .get_or_init(|| hash_password("dummy-password").unwrap_or_default())
            .clone(),
    };
    let parsed = PasswordHash::new(&stored).map_err(|_| ApiError::Internal)?;
    let ok = Argon2::default()
        .verify_password(password.as_bytes(), &parsed)
        .is_ok();
    Ok(ok && exists)
}

/// DELETE /v1/sessions (çıkış)
pub async fn delete_session(
    State(state): State<AppState>,
    session: Session,
) -> Result<StatusCode, ApiError> {
    sqlx::query("DELETE FROM sessions WHERE token_hash = $1")
        .bind(&session.token_hash)
        .execute(&state.db)
        .await
        .map_err(|_| ApiError::Internal)?;
    Ok(StatusCode::NO_CONTENT)
}

/// POST /v1/accounts
/// Loglara şifre veya e-posta gibi kişisel veri yazılmaz.
pub async fn create_account(
    State(state): State<AppState>,
    headers: HeaderMap,
    addr: Option<ConnectInfo<SocketAddr>>,
    Json(payload): Json<RegisterRequest>,
) -> Result<(StatusCode, Json<AccountResponse>), ApiError> {
    if !state
        .rate_limiter
        .check(&client_key(&headers, addr, state.trust_proxy))
    {
        return Err(ApiError::TooManyRequests);
    }

    let email = normalize_email(&payload.email)?;
    validate_password(&payload.password)?;

    let password = payload.password;
    let password_hash = tokio::task::spawn_blocking(move || hash_password(&password))
        .await
        .map_err(|_| ApiError::Internal)??;

    let row = sqlx::query_as::<_, (Uuid, chrono::DateTime<Utc>)>(
        "INSERT INTO accounts (email, password_hash) VALUES ($1, $2) RETURNING id, created_at",
    )
    .bind(&email)
    .bind(&password_hash)
    .fetch_one(&state.db)
    .await
    .map_err(|e| {
        if let sqlx::Error::Database(db_err) = &e {
            if db_err.code().as_deref() == Some("23505") {
                return ApiError::EmailAlreadyExists;
            }
        }
        tracing::error!("account_create_failed");
        ApiError::Internal
    })?;

    tracing::info!(account_id = %row.0, "account_created");

    Ok((
        StatusCode::CREATED,
        Json(AccountResponse {
            account_id: row.0,
            created_at: row.1,
        }),
    ))
}

/// POST /v1/sessions
/// Hız sınırlı giriş uç noktası; şifre ve belirteç loglanmaz.
pub async fn create_session(
    State(state): State<AppState>,
    headers: HeaderMap,
    addr: Option<ConnectInfo<SocketAddr>>,
    Json(payload): Json<LoginRequest>,
) -> Result<(StatusCode, Json<SessionResponse>), ApiError> {
    if !state
        .rate_limiter
        .check(&client_key(&headers, addr, state.trust_proxy))
    {
        return Err(ApiError::TooManyRequests);
    }

    let email = normalize_email(&payload.email)?;

    let account = sqlx::query_as::<_, (Uuid, String)>(
        "SELECT id, password_hash FROM accounts WHERE email = $1",
    )
    .bind(&email)
    .fetch_optional(&state.db)
    .await
    .map_err(|_| ApiError::Internal)?;

    // Hesap yoksa da aynı maliyette doğrulama yapılır: süre farkından e-posta sızmasın.
    let account_id = account.as_ref().map(|a| a.0);
    let stored_hash = account.map(|a| a.1);
    let password = payload.password;
    let valid = tokio::task::spawn_blocking(move || verify_password(&password, stored_hash))
        .await
        .map_err(|_| ApiError::Internal)??;
    let account_id = account_id
        .filter(|_| valid)
        .ok_or(ApiError::InvalidCredentials)?;

    let token = generate_session_token();
    let token_hash = hash_token(&token);
    let expires_at = Utc::now() + Duration::hours(state.session_ttl_hours);

    sqlx::query("INSERT INTO sessions (account_id, token_hash, expires_at) VALUES ($1, $2, $3)")
        .bind(account_id)
        .bind(&token_hash)
        .bind(expires_at)
        .execute(&state.db)
        .await
        .map_err(|_| ApiError::Internal)?;

    tracing::info!(account_id = %account_id, "session_created");

    Ok((
        StatusCode::CREATED,
        Json(SessionResponse {
            account_id,
            token,
            expires_at,
        }),
    ))
}
