# Prompt Dosya Formatı

Uygulama (Rust çekirdek) ve değerlendirme betikleri (`evals/run.py`) aynı prompt klasör yapısını okur.

## Klasör Yapısı

```text
prompts/<görev>/<sürüm>/
├── system.md      # Sistem talimatı
├── user.md        # Kullanıcı mesajı şablonu, değişkenler {{degisken}} biçiminde
└── meta.toml      # Görev üst verisi
```

## `meta.toml` Alanları

```toml
model_sinifi = "hizli"           # "hizli" | "guclu"
sema = "question_draft.json"     # contracts/ altındaki JSON şema dosya adı
aciklama = "Müşteri soru cevabı taslağı v1"
```

## Kurallar

1. Her prompt değişikliği yeni bir sürüm klasörü (`v2`, `v3`, ...) veya değerlendirme raporuyla birlikte yapılır.
2. Şablon değişkenleri `{{degisken}}` biçimindedir; JSON nesneleri veya listeler otomatik serileştirilir.
3. Prompt değişiklikleri `evals/run.py` çalıştırılmadan birleştirilmez.
