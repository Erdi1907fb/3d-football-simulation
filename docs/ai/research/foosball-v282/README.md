# V282 · Acil langırt akış düzeltmesi

Kullanıcı çok hızlı dar kapsamlı düzeltme istedi. Fizik dışındaki kamera/kalite/gerçek yüz/forma/isim/sonuç/tribün sevinci ve korunan analiz değiştirilmedi. Yeni model/ses paketi yok.

- İki orta saha çubuğu bulunan dizilişlerde merkezdeki7.2m boşluk giderildi: çubuklar±2m, en büyük hat aralığı4m. Diğer üç/dört orta çubuklu yerleşimler ve asgari2.4m güvenlik korunur.
- Eski “yavaş<.09m/s” ve dar pinned kontrolü, düşük hızla santimetrelerce kayan veya çubukların erişimi dışında yana giden topu yakalamıyordu. Yere yakın, son oyuncu temasından beri sakin ve yavaş/erişilemez top için .60s biriken açık deadball kuralı var. Gizli kaçış itkisi veya gol kotası değil; TOP YENİDEN BAŞLANGIÇ akışı ve durmuş saatle yeni nötr servis.
- Çubuk ivme/hizalama cevabı ve ayağın gelen topa vuruş zamanı iyileştirildi. Savunma hizası eski rastgele hücum hedefinden sapmaz. Dönüşü başlamış çubuklar kısa yeniden başlangıçta kesilmez; bütün devrini bitirir, snap/reset dönüşü yok.
- İlk servis .22s; gol sonrası2.0s file görünümü+.18s servis (önce2.8+1.1s); ölü top .12+.16s (önce.35+.45s). Düşük servis yüksekliği ve6–8.5m/s gerçek ilk hız, iki yöne tohumlu nötr drop. Top canlı oyunda ışınlanmaz, duraklama açıkça gösterilir. Gol net fiziği, tam çizgi geçişi ve skoru hesaplayan temaslar korunur.

## Aynı 24 senaryonun ölçümü

4-3-3 / 3-5-2 / 4-2-3-1 ×8seed ×60aktif saniye:

| Ölçüm | V281 | V282 |
|---|---:|---:|
| Yavaş canlı topun en uzun süresi |13.01s|0.94s|
| Çubukların erişimi dışındaki yatay oyalanma |15.68s|0.93s|
| Gerçek şut temasları toplamı |965|1812|

Ölçümler yalnız canlı/yere yakın top içindir; gol ve final kutlaması “ölü bekleme” sayılmadı. Tüm olası seedlerde sıfır bekleme garantisi değildir. `before.json`, `flow-tests.json` gerçek kayıtları içerir. Yeni kural skoru değiştirebilir; iki tarafın galibiyeti ve beraberlik doğal fizik çıktısıdır, zorlanmış gol yok.

## Kontroller

-64diziliş çifti, gerçek boot/şaft/duvar/net/çizgi, deterministik kayıt, saat, seçili kadro/gerçek analiz korunumu PASS (`physics-tests.json`).
-24akış senaryosu: yavaş/erişimsiz durum<1.1s, kısa servis/restart, fiziksel gol ve24kayıtta açı sıçraması yok PASS (`flow-tests.json`).
-10Node/gerçek Chromium senaryosu: tüm temas konum/hız/çubuk durumları birebir PASS (`parity.json`).
-12üretim Three kamera kombinasyonu: iki gerçek kazanan ×3açı×2oran, süreklilik/ivme/seek PASS; kutlama/beraberlik/kısa isimli anlatım testi PASS (`camera-tests.json`, `presentation-tests.json`). Kamera sayısal matris testidir,12GPU video iddiası yok.
-V281→V282kimlik/GET/base/documentroot/symlink/overwrite/özel yedek/rollback/566hash/selfdelete, gerçek PHP+Chromium form PASS (`installer-tests.json`, `installer-browser.json`).
-Kullanıcının açık aciliyet talebi nedeniyle tam genel101test bu dar hotfixte tekrarlanmadı. TemelV281'de100kontrol geçmişti. Yeni akış testi genel runner'a sonraki tam çalıştırmalar için eklendi. Ayrıntı `validation.json`. Yeni tam MP4/GPU/telefon matrisi çalıştırılmış sayılmaz.

## Küçük PHP kurulumu

Canlı build281/filesMatchtrue doğrulandı. `next90-update-v282.zip`134753bayt (~135KB), tek kök0644PHP181360bayt. Hashler `delivery.json`.

1. ZIP'i `public_html` içine yükleyip aynı klasöre çıkarın.
2. `/next90-update-v282.php` adresinde sohbetin yeniV282özel kodunu yapıştırıp **Güncellemeyi uygula** düğmesine basın.
3. Başarıda kurucu kendini siler; build282/filesMatchtrue olur. Eski değişen dosyalar özel webroot-dışı yedekte; asıl dosyalar üzerine yazılır, `(1)`kopyası yaratılmaz. Modeller/kitler/özel veri korunur.

Özel kod yalnız `/tmp/next90-v282-install-key.txt` bağlantısıyla kullanıcıya verilir. Kamuya açık PHPyalnızSHA256özetini taşır. Main push canlı Hostinger kurulumunu yapmaz.
