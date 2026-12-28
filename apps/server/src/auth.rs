use axum::{
    async_trait,
    extract::FromRequestParts,
    http::{header::AUTHORIZATION, request::Parts},
};
use uuid::Uuid;

use crate::{error::ApiError, routes::accounts::hash_token, AppState};

/// `Authorization: Bearer <belirteç>` ile doğrulanmış oturum.
pub struct Session {
    pub account_id: Uuid,
    pub token_hash: String,
}

#[async_trait]
impl FromRequestParts<AppState> for Session {
    type Rejection = ApiError;

    async fn from_request_parts(parts: &mut Parts, state: &AppState) -> Result<Self, ApiError> {
        let token = parts
            .headers
            .get(AUTHORIZATION)
            .and_then(|v| v.to_str().ok())
            .and_then(|v| v.strip_prefix("Bearer "))
            .ok_or(ApiError::Unauthorized)?;
        let token_hash = hash_token(token);
        let account_id = sqlx::query_scalar::<_, Uuid>(
            "SELECT account_id FROM sessions WHERE token_hash = $1 AND expires_at > NOW()",
        )
        .bind(&token_hash)
        .fetch_optional(&state.db)
        .await
        .map_err(|_| ApiError::Internal)?
        .ok_or(ApiError::Unauthorized)?;

        Ok(Self {
            account_id,
            token_hash,
        })
    }
}
