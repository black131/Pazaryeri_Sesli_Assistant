#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::time::{SystemTime, UNIX_EPOCH};

use keyring::Entry;
use marketplace::{
    trendyol::{Trendyol, PROD_URL},
    MarketplaceAdapter, MarketplaceError, Question,
};
use serde::{Deserialize, Serialize};

const CREDENTIALS_SERVICE: &str = "com.pazaryeri.satici-asistani";
const CREDENTIALS_ACCOUNT: &str = "trendyol";
const QUESTION_WINDOW_MS: i64 = 13 * 24 * 60 * 60 * 1000;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AppStatusDto {
    version: &'static str,
    db_ready: bool,
    store_name: &'static str,
    runtime: &'static str,
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct TrendyolCredentials {
    seller_id: String,
    api_key: String,
    api_secret: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TestTrendyolResponse {
    ok: bool,
    message: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct QuestionDto {
    id: String,
    product_name: String,
    text: String,
    created_at_ms: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct QuestionPageDto {
    questions: Vec<QuestionDto>,
    page: u32,
    total_pages: u32,
}

impl From<Question> for QuestionDto {
    fn from(question: Question) -> Self {
        Self {
            id: question.id,
            product_name: question.product_name,
            text: question.text,
            created_at_ms: question.created_at_ms,
        }
    }
}

fn validate_credentials(credentials: &TrendyolCredentials) -> Result<u64, String> {
    if credentials.api_key.trim().is_empty() || credentials.api_secret.trim().is_empty() {
        return Err("Trendyol API bilgileri boş olamaz.".into());
    }
    credentials
        .seller_id
        .trim()
        .parse()
        .map_err(|_| "Satıcı ID sayısal olmalıdır.".into())
}

fn adapter(credentials: &TrendyolCredentials) -> Result<Trendyol, String> {
    let seller_id = validate_credentials(credentials)?;
    Trendyol::new(
        PROD_URL,
        seller_id,
        credentials.api_key.clone(),
        credentials.api_secret.clone(),
        "PazaryeriSaticiAsistani",
    )
    .map_err(|error| error.to_string())
}

fn credential_entry() -> Result<Entry, String> {
    Entry::new(CREDENTIALS_SERVICE, CREDENTIALS_ACCOUNT)
        .map_err(|_| "Windows Kimlik Bilgisi Yöneticisi açılamadı.".to_string())
}

fn load_credentials() -> Result<TrendyolCredentials, String> {
    let stored = credential_entry()?
        .get_password()
        .map_err(|_| "Trendyol bağlantısı bulunamadı. Kurulumdan mağazanı bağla.".to_string())?;
    serde_json::from_str(&stored)
        .map_err(|_| "Saklanan Trendyol bağlantısı okunamadı. Yeniden bağla.".to_string())
}

fn current_time_ms() -> Result<i64, String> {
    let duration = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|_| "Sistem saati okunamadı.".to_string())?;
    i64::try_from(duration.as_millis())
        .map_err(|_| "Sistem saati desteklenen aralığın dışında.".into())
}

fn marketplace_error(error: MarketplaceError) -> String {
    error.to_string()
}

#[tauri::command]
fn get_app_status() -> AppStatusDto {
    AppStatusDto {
        version: env!("CARGO_PKG_VERSION"),
        db_ready: false,
        store_name: "Örnek Mağaza",
        runtime: "tauri",
    }
}

#[tauri::command]
async fn test_trendyol_connection(payload: TrendyolCredentials) -> TestTrendyolResponse {
    let result = async {
        let client = adapter(&payload)?;
        let end_ms = current_time_ms()?;
        client
            .fetch_questions(end_ms - 24 * 60 * 60 * 1000, end_ms, 0)
            .await
            .map_err(marketplace_error)?;
        Ok::<(), String>(())
    }
    .await;

    match result {
        Ok(()) => TestTrendyolResponse {
            ok: true,
            message: "OK".into(),
        },
        Err(message) => TestTrendyolResponse { ok: false, message },
    }
}

#[tauri::command]
fn save_trendyol_credentials(payload: TrendyolCredentials) -> Result<(), String> {
    validate_credentials(&payload)?;
    let encoded = serde_json::to_string(&payload)
        .map_err(|_| "Trendyol bağlantısı güvenli biçimde hazırlanamadı.".to_string())?;
    credential_entry()?.set_password(&encoded).map_err(|_| {
        "Trendyol bilgileri Windows Kimlik Bilgisi Yöneticisi'ne kaydedilemedi.".into()
    })
}

#[tauri::command]
async fn list_pending_questions(page: u32) -> Result<QuestionPageDto, String> {
    let credentials = load_credentials()?;
    let client = adapter(&credentials)?;
    let end_ms = current_time_ms()?;
    let questions = client
        .fetch_questions(end_ms - QUESTION_WINDOW_MS, end_ms, page)
        .await
        .map_err(marketplace_error)?;

    Ok(QuestionPageDto {
        questions: questions
            .questions
            .into_iter()
            .map(QuestionDto::from)
            .collect(),
        page,
        total_pages: questions.total_pages,
    })
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_app_status,
            test_trendyol_connection,
            save_trendyol_credentials,
            list_pending_questions
        ])
        .run(tauri::generate_context!())
        .expect("Pazaryeri Satıcı Asistanı başlatılamadı");
}
