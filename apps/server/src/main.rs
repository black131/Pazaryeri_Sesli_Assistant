use std::{net::SocketAddr, time::Duration};

use pazaryeri_server::{build_app_with, config::AppConfig};
use sqlx::postgres::PgPoolOptions;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let _ = dotenvy::dotenv();

    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "pazaryeri_server=info".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    let cfg = AppConfig::from_env().map_err(|error| {
        std::io::Error::new(std::io::ErrorKind::InvalidInput, format!("Yapılandırma hatası: {error}"))
    })?;

    let db = PgPoolOptions::new()
        .max_connections(cfg.db_max_connections)
        .acquire_timeout(Duration::from_secs(10))
        .connect(&cfg.database_url)
        .await
        .map_err(|error| {
            std::io::Error::new(
                std::io::ErrorKind::ConnectionRefused,
                format!("PostgreSQL bağlantısı kurulamadı: {error}"),
            )
        })?;

    sqlx::migrate!("./migrations")
        .run(&db)
        .await
        .map_err(|error| {
            std::io::Error::other(format!("Veritabanı migrasyonu başarısız: {error}"))
        })?;

    sqlx::query("DELETE FROM sessions WHERE expires_at <= NOW()")
        .execute(&db)
        .await
        .map_err(|error| std::io::Error::other(format!("Süresi dolmuş oturumlar temizlenemedi: {error}")))?;

    let app = build_app_with(
        db,
        cfg.session_ttl_hours,
        cfg.auth_rate_limit_per_min,
        cfg.trust_proxy,
        cfg.stt,
    );

    let addr: SocketAddr = cfg.bind_addr.parse().map_err(|error| {
        std::io::Error::new(
            std::io::ErrorKind::InvalidInput,
            format!("Geçersiz SERVER_BIND_ADDR: {error}"),
        )
    })?;
    tracing::info!(%addr, "server_started");

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .map_err(|error| std::io::Error::other(format!("Port dinlenemedi: {error}")))?;

    let shutdown = async {
        let ctrl_c = tokio::signal::ctrl_c();
        #[cfg(unix)]
        {
            use tokio::signal::unix::{signal, SignalKind};
            let mut term = signal(SignalKind::terminate()).expect("SIGTERM dinlenemedi");
            tokio::select! { _ = ctrl_c => {}, _ = term.recv() => {} }
        }
        #[cfg(not(unix))]
        let _ = ctrl_c.await;
    };

    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .with_graceful_shutdown(shutdown)
    .await
    .map_err(|error| std::io::Error::other(format!("Sunucu beklenmedik şekilde sonlandı: {error}")))?;

    Ok(())
}
