//! Sesli komut anlama: kural tabanlı, deterministik. Yapay zeka kullanmaz, rakam üretmez.
//! Sunucu iş verisi tutmaz; dönen niyeti masaüstü uygulaması yerelde uygular.

use serde::{Deserialize, Serialize};

use crate::{config::SttConfig, error::ApiError};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Intent {
    Briefing,
    PendingQuestions,
    PendingApprovals,
    LosingProducts,
    MissingCost,
    Approve,
    Reject,
    Unknown,
}

#[derive(Debug, Serialize)]
pub struct AssistantReply {
    pub intent: Intent,
    /// Masaüstünün seslendireceği metin.
    pub speech: &'static str,
    /// true ise hiçbir işlem yapılmaz; kullanıcı ekranda onaylamalıdır.
    pub requires_confirmation: bool,
}

fn words(text: &str) -> Vec<String> {
    text.replace('İ', "i")
        .replace('I', "ı")
        .to_lowercase()
        .split(|c: char| !c.is_alphabetic())
        .filter(|w| !w.is_empty())
        .map(String::from)
        .collect()
}

pub fn parse_intent(text: &str) -> Intent {
    let w = words(text);
    let is = |list: &[&str]| w.iter().any(|x| list.contains(&x.as_str()));
    let starts = |p: &str| w.iter().any(|x| x.starts_with(p));

    // Olumsuz ifadeler asla onay sayılmaz.
    if is(&[
        "onaylama",
        "onaylamıyorum",
        "onaylamayın",
        "reddetme",
        "değil",
    ]) {
        Intent::Unknown
    } else if is(&["reddet", "reddediyorum"]) {
        Intent::Reject
    } else if is(&["onayla", "onaylıyorum"]) {
        Intent::Approve
    } else if starts("zarar") {
        Intent::LosingProducts
    } else if starts("maliyet") {
        Intent::MissingCost
    } else if starts("onay") {
        Intent::PendingApprovals
    } else if starts("soru") {
        Intent::PendingQuestions
    } else if starts("brifing") || starts("özet") || starts("bugün") {
        Intent::Briefing
    } else {
        Intent::Unknown
    }
}

pub fn reply_for(intent: Intent) -> AssistantReply {
    let speech = match intent {
        Intent::Briefing => "Bugünün özetini açıyorum.",
        Intent::PendingQuestions => "Cevap bekleyen soruları açıyorum.",
        Intent::PendingApprovals => "Onay kuyruğunu açıyorum.",
        Intent::LosingProducts => "Zarar eden ürünleri listeliyorum.",
        Intent::MissingCost => "Maliyeti eksik ürünleri listeliyorum.",
        Intent::Approve => "Onaylamak için ekrandaki taslağı kontrol edip onay ver.",
        Intent::Reject => "Reddetmek için ekrandaki taslağı kontrol edip onay ver.",
        Intent::Unknown => {
            "Anlayamadım. Özet, sorular, onaylar veya zarar eden ürünler diyebilirsin."
        }
    };
    AssistantReply {
        intent,
        speech,
        requires_confirmation: matches!(intent, Intent::Approve | Intent::Reject),
    }
}

#[derive(Deserialize)]
struct Transcription {
    text: String,
}

/// Ses saklanmaz ve loglanmaz; yalnızca tanıma servisine iletilir.
pub async fn transcribe(
    http: &reqwest::Client,
    cfg: &SttConfig,
    audio: Vec<u8>,
    mime: &str,
) -> Result<String, ApiError> {
    let ext = match mime {
        "audio/wav" => "wav",
        "audio/webm" => "webm",
        "audio/ogg" => "ogg",
        "audio/mpeg" => "mp3",
        _ => return Err(ApiError::BadRequest("Desteklenmeyen ses biçimi.".into())),
    };
    let part = reqwest::multipart::Part::bytes(audio)
        .file_name(format!("komut.{ext}"))
        .mime_str(mime)
        .map_err(|_| ApiError::Internal)?;
    let form = reqwest::multipart::Form::new()
        .text("model", cfg.model.clone())
        .text("language", "tr")
        .part("file", part);

    let result: Transcription = http
        .post(&cfg.url)
        .bearer_auth(&cfg.api_key)
        .multipart(form)
        .send()
        .await
        .and_then(|r| r.error_for_status())
        .map_err(|_| ApiError::Upstream)?
        .json()
        .await
        .map_err(|_| ApiError::Upstream)?;
    Ok(result.text)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn understands_turkish_commands() {
        assert_eq!(parse_intent("Bugün ne yapmalıyım?"), Intent::Briefing);
        assert_eq!(parse_intent("BEKLEYEN SORULAR"), Intent::PendingQuestions);
        assert_eq!(
            parse_intent("onay bekleyenleri göster"),
            Intent::PendingApprovals
        );
        assert_eq!(parse_intent("zarar eden ürünler"), Intent::LosingProducts);
    }

    #[test]
    fn writes_need_confirmation_and_negation_never_approves() {
        assert!(reply_for(parse_intent("bunu onayla")).requires_confirmation);
        assert_eq!(parse_intent("sakın onaylama"), Intent::Unknown);
        assert_eq!(parse_intent("onayla değil"), Intent::Unknown);
    }
}
