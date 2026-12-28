//! Pazaryerinden bağımsız adaptör katmanı. Bu sürüm yalnızca OKUR.
//! Yazma işlemleri onay kuyruğu hazır olmadan eklenmemeli.

use std::future::Future;

pub mod trendyol;

#[derive(Debug, thiserror::Error)]
pub enum MarketplaceError {
    #[error("Pazaryeri bilgileri hatalı görünüyor. API bilgilerini kontrol et.")]
    Auth,
    #[error("İstek sınırı aşıldı.")]
    RateLimited,
    #[error("Pazaryeri hata döndürdü (HTTP {0}).")]
    Http(u16),
    #[error("Pazaryerine ulaşılamadı ya da yanıt okunamadı.")]
    Network,
    #[error("Tarih aralığı geçersiz: en fazla 14 gün olabilir.")]
    InvalidWindow,
}

/// Müşteri kimliği ve adı bilerek alınmaz (kişisel veri).
#[derive(Debug, Clone)]
pub struct Question {
    pub id: String,
    pub product_name: String,
    pub text: String,
    pub created_at_ms: i64,
}

pub struct QuestionPage {
    pub questions: Vec<Question>,
    pub total_pages: u32,
}

/// Hepsiburada ve diğerleri bu arayüzü uygulayarak eklenir.
pub trait MarketplaceAdapter {
    /// Cevap bekleyen sorular. Zamanlar epoch milisaniye; `page` 0'dan başlar.
    fn fetch_questions(
        &self,
        start_ms: i64,
        end_ms: i64,
        page: u32,
    ) -> impl Future<Output = Result<QuestionPage, MarketplaceError>> + Send;
}
