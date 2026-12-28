# Hafta 1 — Metehan Görevleri Kurulum ve Doğrulama Rehberi

Bu paket `C:\Users\METEHAN\Desktop\Pazaryeri_Sesli_Assistant` klasörüne çıkarılmak üzere hazırlanmıştır.

## İçerik
- **H1-M1 (`apps/desktop/ui`):** Vite + React + TypeScript (strict) + Tailwind + React Router + TanStack Query arayüz iskeleti, `src/api/` komut sarmalayıcısı, sol menü + üst bar yerleşimi, 6 sayfa ve `src/locales/tr.json`.
- **H1-M2 (`apps/desktop/ui/src/components/ui`):** Temel bileşen seti, sıralama/filtre/sayfalamalı `DataTable`, para/tarih/kalan süre biçimlendiricileri ve `/dev/bilesenler` örnek sayfası.
- **H1-M3 (`apps/desktop/ui/src/pages/SetupWizardPage.tsx`):** 6 adımlı, doğrulamalı Kurulum Sihirbazı (mock komutlarla).
- **H1-M4 (`apps/server`):** Rust/axum merkezi sunucu iskeleti, tüm 6 sunucu tablosu + `sessions` için PostgreSQL `sqlx` migrasyonu, `POST /v1/accounts`, `POST /v1/sessions`, `GET /health`, hız sınırı, argon2 parola özeti, `docker-compose.yml` ve entegrasyon testleri.
- **H1-M5 (`evals/`, `prompts/README.md`):** Prompt değerlendirme çalıştırıcısı (`evals/run.py`), 5 kayıtlık örnek set ve doğrulanmış örnek rapor.

## Windows'ta Çalıştırma Komutları

### 1. Arayüz (H1-M1, H1-M2, H1-M3)
```powershell
cd C:\Users\METEHAN\Desktop\Pazaryeri_Sesli_Assistant\apps\desktop\ui
npm install
npm run dev
```
- Tarayıcıda `http://localhost:1420` açılır.
- `/dev/bilesenler` adresinde tüm temel bileşenler, `/kurulum` adresinde 6 adımlı kurulum sihirbazı test edilebilir.

### 2. Merkezi Sunucu (H1-M4)
```powershell
cd C:\Users\METEHAN\Desktop\Pazaryeri_Sesli_Assistant\apps\server
copy .env.example .env
docker compose up --build
```
- Sağlık kontrolü: `http://localhost:8080/health`
- Entegrasyon testleri (PostgreSQL ayaktayken):
```powershell
$env:DATABASE_URL="postgres://pazaryeri:pazaryeri_dev@localhost:5432/pazaryeri"
cargo test -- --ignored
```

### 3. Değerlendirme Çalıştırıcısı (H1-M5)
```powershell
cd C:\Users\METEHAN\Desktop\Pazaryeri_Sesli_Assistant
python -m pip install -r evals\requirements.txt
python evals\run.py --task sample_question --version v1 --dataset evals\sample_question\set-v1.jsonl --provider mock --model mock-v1
```
