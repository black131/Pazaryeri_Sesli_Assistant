use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde::Serialize;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum ApiError {
    #[error("Geçersiz girdi: {0}")]
    BadRequest(String),
    #[error("Bu e-posta adresi zaten kayıtlı.")]
    EmailAlreadyExists,
    #[error("E-posta veya şifre hatalı.")]
    InvalidCredentials,
    #[error("Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar dene.")]
    TooManyRequests,
    #[error("Oturum geçersiz veya süresi dolmuş.")]
    Unauthorized,
    #[error("Ses tanıma şu an yapılandırılmamış.")]
    VoiceDisabled,
    #[error("Ses tanıma servisine ulaşılamadı.")]
    Upstream,
    #[error("Sunucu hatası")]
    Internal,
}

#[derive(Serialize)]
struct ErrorBody {
    error: String,
    code: &'static str,
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        use ApiError::*;
        let (status, code) = match self {
            BadRequest(_) => (StatusCode::BAD_REQUEST, "bad_request"),
            EmailAlreadyExists => (StatusCode::CONFLICT, "email_exists"),
            InvalidCredentials => (StatusCode::UNAUTHORIZED, "invalid_credentials"),
            TooManyRequests => (StatusCode::TOO_MANY_REQUESTS, "rate_limited"),
            Unauthorized => (StatusCode::UNAUTHORIZED, "unauthorized"),
            VoiceDisabled => (StatusCode::SERVICE_UNAVAILABLE, "voice_disabled"),
            Upstream => (StatusCode::BAD_GATEWAY, "upstream_error"),
            Internal => (StatusCode::INTERNAL_SERVER_ERROR, "internal"),
        };
        (
            status,
            Json(ErrorBody {
                error: self.to_string(),
                code,
            }),
        )
            .into_response()
    }
}
