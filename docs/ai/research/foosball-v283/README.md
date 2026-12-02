# V283 · Langırt skor çeşitliliği ve dar alan sıkışması

Sabit skor seçilmez. Runtime seedleri tekrar deneyip gollü sonucu seçmez, düşük skoru silmez, kaleyi büyütmez ve topa gizli gol kuvveti eklemez. Gol yalnız gerçek topun kale çizgisini geçmesidir. Gerçek11v11analizi, seçili oyuncu/forma/yüz, kamera kalitesi ve final kutlama sistemi korunur.

## Değişiklik

- Çubukların eski yanal hedefi topun bulunduğu açıya göre kaleyi hedeflemiyordu. Hücum vuruşları artık top/kaleye uzaklık ve kalecinin tarafına göre köşe hedefi kurar. Bu hedef gerçek çubuğun yanal yerleşimi/ayak temasıyla uygulanır; topun hızı hedefe ışınlanmaz.
- Kaleci ve saha çubukları her240Hzadımda anında kusursuz yanal hizalanmaz.48örnekli sınırlı gözlem geçmişinden rol/nitelik/tohum bazlı tepki gecikmesi okunur. Kaleci kayma hızı daha makuldür. Oyuncu profili/rating etkisi korunur.
- Tohum başında sınırlı tempo(.90–1.20) ve tepki formu(.78–1.26) seçilir. Daha açık ve daha kontrollü oyunlar oluşabilir; bu seçim hiçbir skoru aramaz. Aynı code/kadro/ayar hâlâ aynı kaydı verir. Yeni/boş code gerçek yeni seed üretir; gerçek analiz aynı kalır.
- Erişim yalnız xmesafesi değildir: topun zkonumunun o çubuktaki oyuncuların kayma menziline girmesi de kontrol edilir. Kaleci hizasında ama taç kenarında erişilemeyen top artık sonsuza kadar canlı kalmaz.
- Son .85s içinde yaklaşık1.4×1.4malanda .70süstü kıpırdanıp kalan top, hızına bakılmadan görünür yeniden başlangıca gider. Havada şafta sıkışan top için yspan<.30m kontrolü de var; yalnız yere yakınlık aranmaz. Yavaş drift süresi .60→.45s. Kısa saat-duran servis, başlayan çubuk dönüşlerinin tamamlanması ve fiziksel net korunur.

## Aynı120deneme: üç diziliş ×40seed ×90aktif saniye

Fenerbahçe/Galatasaray kayıtlı oyuncuları;4-3-3/3-5-2/4-2-3-1. Diğer takım ve tohumlarda aynı yüzdeler garanti edilmez.

| Ölçüm | V282 | V283 |
|---|---:|---:|
|0–0|51|19|
|Toplam1gol|44|30|
|Toplam3+gol|8|42|
|Toplam5+gol|1|11|
|En yüksek toplamgol|5|8|
|Farklı skor|10|21|
|Ortalama gol|0.875|2.175|

0–0/1–0/0–1korunur. Yeni örnekler2–2,3–2,4–2,3–5,5–3. Testler yalnız popülasyon regresyonudur; runtime maç başına gol kotası uygulamaz. Kayıtlar `before-distribution.json`, `variety-tests.json`.

## Akış ve kontroller

-24akış denemesi60s: en uzun yavaş durum .746s, erişimsiz yan kayma .700s,1.4×1.4×.30m sabit hacimde kalma .871s. Temas sırasında hızlı titreşme ve yükselmiş kilitlenme de ölçülür. Açı snap yok (`flow-tests.json`).
-64diziliş/gerçek temas-net-çizgi/saat/veri/tekrar PASS (`physics-tests.json`).
-10Node/gerçek Chromium senaryosu: tam temas durumları birebir PASS (`parity.json`).
-12üretim Three kamera kombinasyonu (iki gerçek kazanan×üçaçı×ikioran) süreklilik/seek, kazanan kutlaması/beraberlik/kısa TR-EN anlatım PASS (`camera-tests.json`, `presentation-tests.json`). Kamera testi sayısal matris testidir,12GPU film değildir.
-32yeni senaryo kodu ve32fizik tohumu farklı; mevcut veri analizi aynı. Rain/snow gerçekgol kontrolü PASS (`variety-tests.json`).
-Gerçek stüdyo/22kafa/file/gol kadrajı tarayıcı kontrolü PASS (`goal-visual.json`). Bu görsel koşudan sonra yalnız son havadaki dar-hacim şartı eklendi; son şart unit/flow/parity ile doğrulandı. Yeni tam MP4/GPU/telefon matrisi iddia edilmez.
-Son V282→283PHP: auth/GET/base/documentroot/symlink/overwrite/özel yedek/rollback/566hash/selfdelete ve gerçek PHP+Chromium form PASS (`installer-tests.json`, `installer-browser.json`).
-Önceki açık acil/hızlı hotfix talebi sürdürülerek tam genel102test yeniden çalıştırılmadı. Yeni çeşitlilik testi genel runner'a eklendi. TemelV281full100veV282hedefli kontroller geçmişti. `validation.json` sınırları kaydeder.

## Küçük PHP kurulumu

Canlı build282/filesMatchtrue doğrulandı. ZIP tek kök0644PHP içerir. Boyut/hash `delivery.json`; modeller/kitler/özel config korunur.

1. `next90-update-v283.zip` dosyasını `public_html` içine yükleyip aynı klasöre çıkarın.
2. `/next90-update-v283.php` adresinde yeniV283özel kodunu yapıştırıp **Güncellemeyi uygula** düğmesine basın.
3. Başarıda build283/filesMatchtrue, kurucu kendini siler. Eski değişen dosyalar webroot dışında özel yedekte; canonical üzerine yazma, hata geri alma. Bilinmeyen dosyalar silinmez, yeni(1)kopyası yaratılmaz.

Özel kod yalnız `/tmp/next90-v283-install-key.txt` bağlantısıyla kullanıcıya verilir, kamuya açık PHPyalnızSHA256özetini taşır. Main push canlı Hostinger kurulumu değildir.
