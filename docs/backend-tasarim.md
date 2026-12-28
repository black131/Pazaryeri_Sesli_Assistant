# Pazaryeri sesli asistan — backend tasarımı

## Mevcut durum

- `apps/server`: Rust/Axum, PostgreSQL ve SQLx. Merkezi şema hesap, cihaz, lisans, model kullanım kaydı, Telegram bağlantısı ve komut kuyruğu için tablolar içeriyor. Ürün, maliyet ve mesaj içeriği merkezde tutulmamak üzere tasarlanmış.
- `voice.rs`: Türkçe komutları kurallarla niyete dönüştürüyor. Ses uç noktası yapılandırılmış STT servisine ses gönderiyor; bu akış cevap taslağı üreten bir dil modeli çağırmıyor.
- Masaüstü: ses paneli kayıt, metin girişi, seslendirme ve ekran yönlendirmesi sağlıyor. Soru, onay, ürün ve ilan sayfaları henüz boş durum ekranları. Kurulum sihirbazında asistan ve kullanıcının kendi modelini seçme seçenekleri var; bağlantıların önemli kısmı mock.
- `contracts/sample_question.json`, `prompts/sample_question/v1` ve `evals/`: ürün bilgisine dayalı soru taslağı sözleşmesi ve değerlendirme örneği. Çalışan bir üretim taslak servisi henüz tanımlı değil.

## Önerilen yerleşim

Masaüstü yerel veri katmanı ürünleri, müşteri sorularını, taslakları ve maliyetleri saklar. Pazaryeri bağdaştırıcısı veriyi eşitler. Merkezi Axum servisi lisans ve kullanım kaydını yönetir. Model çağrısı için tek bir sağlayıcı arayüzü kullanılır; merkezi asistan modunda çağrı merkezde, BYOK modunda masaüstü iş sürecinde yapılır. Kullanıcıya hangi ürün ve soru alanlarının dış sağlayıcıya gönderileceği gösterilir. Ham ses ve müşteri mesajları merkezi veritabanına yazılmaz. STT için cihazda tanıma veya açıkça belirtilen harici işleme tercihi gerekir.

## Soru taslağı akışı

1. Masaüstü pazaryerinden soruyu ve ilgili ürünün doğrulanmış alanlarını alır. Sorudaki gereksiz kişisel bilgileri çıkarır.
2. Sürüm bilgisiyle `sample_question/v1` sistem ve kullanıcı şablonlarını hazırlar. Sağlayıcıdan `answer`, `confidence`, `used_facts`, `needs_seller` alanlarını ister.
3. Çıktı şemaya uymuyorsa veya kullanılan bilgiler ürün alanlarıyla doğrulanamıyorsa taslağı satıcıya yönlendirir. Güven puanı tek başına yayın izni değildir.
4. Taslağı yerel onay kuyruğuna kaydeder. Satıcı metni inceler ve açık onaydan sonra masaüstü bağdaştırıcısı cevabı pazaryerine iletir. Tekrarlanan gönderimleri aynı taslak kimliğiyle önler.
5. Merkezi kullanım kaydına yalnızca görev, sağlayıcı, model, token ve maliyet yazılır. Kota kontrolü ve eşzamanlı kullanım hesabı model çağrısından önce ayrılan bütçeyle yapılır; sonuçla uzlaştırılır.

## Önerilen arayüzler

| Katman | İşlem | Sonuç |
|---|---|---|
| Masaüstü komutu | `list_questions` | Sayfalı soru listesi ve durum |
| Masaüstü komutu | `generate_question_draft(question_id)` | Taslak kimliği, metin, kullanılan bilgiler, inceleme durumu |
| Masaüstü komutu | `review_draft(draft_id, decision, edited_answer)` | Onay veya ret durumu |
| Masaüstü komutu | `publish_draft(draft_id)` | Pazaryeri gönderim sonucu |
| Merkezi HTTP | `POST /v1/ai/question-drafts` | Merkezi modda sözleşmeye uygun taslak ve kullanım kimliği |
| Merkezi HTTP | `GET /v1/ai/usage` | Dönem bazlı kullanım özeti |

Bu yeni işlemler öneridir; mevcut uç noktalar değildir. Taslak isteği ürünün gerekli alanlarını, soru metnini ve prompt sürümünü içerir. Yanıt taslak veya satıcı incelemesi sonucunu taşır. Kota dolu, sağlayıcı zaman aşımı ve geçersiz çıktı ayrı sonuçlar olmalıdır. Soru, onay ve ürün ekranları yükleniyor, boş, hata ve dolu durumlarını göstermelidir.

## Ses akışı

Mevcut `/v1/assistant/command` ve `/v1/assistant/voice` ekran yönlendirmesi için korunur. Niyetler yerel verilere göre ekran filtrelerine dönüştürülür. Onay ve ret komutları yalnızca ilgili taslağı açar; işlem için satıcı ekranda karar verir. Model ile soru taslağı üretimi bu niyet çözümlemesinden ayrı çalışır.

## Uygulama sırası

1. Yerel ürün, soru ve taslak veri modelini ve masaüstü komutlarını tanımla.
2. Sağlayıcı arayüzünü ve merkezi/BYOK çalışma biçimini ekle; prompt sürümünü sabitle.
3. Soru ve onay ekranlarını gerçek veriye bağla; onay sonrası gönderim durumlarını işle.
4. Kullanım ve kota muhasebesini bağla; sesli yönlendirmeyi ekran filtreleriyle tamamla.
5. Mevcut değerlendirme setini genişlet: eksik bilgi, çelişki, yanlış ürün, Türkçe ifade çeşitleri ve geçersiz model çıktıları.

## Antigravity ile çalışma

Antigravity çalışma alanına doğrudan bağlı bir araç bu oturumda görünmüyor. Bu belgeyi ortak tasarım kaynağı olarak açıp aynı depoda uygulama adımlarını izlemek mümkün. Antigravity içindeki model seçimi ile uygulamanın çalışma anındaki model sağlayıcısı ayrı ayarlardır. Uygulama için sağlayıcı, model ve çalışma modu seçimi netleştirilmeli; gerçek model çağrısı yapılandırılmış bir sağlayıcı gerektirir.

## Seçilen model ve Gemini entegrasyonu

Kullanıcının seçimi Gemini 3.5 Flash. Google belgelerinde `gemini-3.5-flash` kullanımdan kaldırılmış olarak işaretleniyor ve isteklerin `gemini-3.6-flash` modeline yönlendirildiği belirtiliyor. Bu nedenle model adı yapılandırılabilir olmalı ve kullanım kaydında istenen model ile sağlayıcının bildirdiği model sürümü ayrı tutulmalı. 3.6 veya 3.8 seçimi kullanıcı kararıdır.

İlk uygulama için Gemini Developer API `generateContent` çağrısı önerilir. Sistem talimatı `prompts/sample_question/v1/system.md` dosyasından, ürün ve soru verisi kullanıcı içeriğinden gelir. `generationConfig` içinde JSON yanıt biçimi ve `contracts/sample_question.json` ile uyumlu yanıt şeması kullanılır. Model metni yerelde ayrıştırılır, alanlar ve güven aralığı doğrulanır. Eksik bilgi veya geçersiz yanıt satıcı incelemesine gider. Sağlayıcı yanıtındaki kullanım bilgileri kullanım kaydına aktarılır.

`evals/run.py` zaten `gemini` sağlayıcısını destekliyor. Modelin değerlendirilmesi için mevcut örnek set kullanılabilir. Bu değerlendirme üretim bağlantısının kurulduğu anlamına gelmez. Gerçek sağlayıcı çağrısı için Gemini API erişimi gerekir.

Kaynaklar

- https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash
- https://ai.google.dev/gemini-api/docs/structured-output
