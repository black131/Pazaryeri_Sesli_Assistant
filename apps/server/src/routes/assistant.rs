use axum::{
    body::Bytes,
    extract::State,
    http::{header::CONTENT_TYPE, HeaderMap},
    Json,
};
use serde::Deserialize;

use crate::{
    auth::Session,
    error::ApiError,
    voice::{parse_intent, reply_for, transcribe, AssistantReply},
    AppState,
};

#[derive(Deserialize)]
pub struct CommandRequest {
    pub text: String,
}

fn limit(state: &AppState, session: &Session) -> Result<(), ApiError> {
    if state
        .assistant_limiter
        .check(&session.account_id.to_string())
    {
        Ok(())
    } else {
        Err(ApiError::TooManyRequests)
    }
}

/// POST /v1/assistant/command: cihazda yazıya çevrilmiş komut.
pub async fn text_command(
    State(state): State<AppState>,
    session: Session,
    Json(req): Json<CommandRequest>,
) -> Result<Json<AssistantReply>, ApiError> {
    limit(&state, &session)?;
    if req.text.trim().is_empty() || req.text.chars().count() > 500 {
        return Err(ApiError::BadRequest("Komut 1-500 karakter olmalı.".into()));
    }
    Ok(Json(reply_for(parse_intent(&req.text))))
}

/// POST /v1/assistant/voice: gövde ham ses, Content-Type audio/*.
pub async fn voice_command(
    State(state): State<AppState>,
    session: Session,
    headers: HeaderMap,
    audio: Bytes,
) -> Result<Json<AssistantReply>, ApiError> {
    limit(&state, &session)?;
    let cfg = state.stt.as_ref().ok_or(ApiError::VoiceDisabled)?;
    let mime = headers
        .get(CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.split(';').next())
        .unwrap_or_default();
    if audio.is_empty() {
        return Err(ApiError::BadRequest("Ses verisi boş.".into()));
    }
    let text = transcribe(&state.http, cfg, audio.to_vec(), mime).await?;
    Ok(Json(reply_for(parse_intent(&text))))
}
