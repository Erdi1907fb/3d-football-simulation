# V281 · Langırt kazanan / taraftar kutlaması

Yeni `foosball-presentation.js` yalnız sunumdur. Kayıtlı fizik, seed, analiz, gol/istatistik veya toplam maç süresi değişmez. Ortak futbolcu/yüz/forma, CelebrationPack üst gövde hareketleri, CarBallCrowd ve VideoCore kullanılır. Yeni model/ses paketi yok.

- Gerçek kazanan varsa tüm kazanan çubuklar önce dik konuma gelir,0.55–2.4s arasında beraber360° döner; sınırlı sağ/sol kayma ve üst gövde sevinçleri eşlik eder.2.4–3.2s oyuncular kendi tribününe döner. Figürler masaya yürüyüp ayrılmaz: her oyuncunun gerçek ölçekli bel pivotu ölçülür ve şafta bağlanır. Takımın oyuncu boyları/kimlikleri/kitleri korunur.
- Kamera1.6–3.1s arasında kendi kale tarafındaki taraftar bloğuna sabit eksenle yumuşak yönelir. Oyuncular ve kazananın gerçek taraftar tepkisi birlikte görünür. Seçili/eşit/ev/deplasman tribün dağılımı aynı kalır. Oyuncu isimleri ve kulübün “Taraftarları / Supporters” etiketi görünür. Sonuç3.8s'den itibaren ortak logo/turnuva kartıyla gelir; ev/deplasman sırası aynı kalır.
- Beraberlikte tam sonuç kartı ilk final karesinde gelir; oyuncu çubuk sevinci, taraftar kutlama reaksiyonu ve final tribün gezisi yoktur. Önceki bir golün taraftar reaksiyonu da finalde taşınmaz. Normal seyircinin arka plandaki hafif bekleme hareketi durdurulmaz.
- Maç içinde isimler yine topa yakın oyuncuların üstündedir. Anlatım isimli ve kısa: `Kanté · Şut`, kaleci temasında `Uğurcan Çakır · Kurtarış`, saha oyuncusu temasında `… · Blok`. EN: Shot/Save/Block. “Çubuk şutu” ve sonuç kartındaki “rod shots” kaldırıldı; durum satırı TOP OYUNDA / TOP OYUNA BAŞLIYOR / GOL / YENİDEN BAŞLANGIÇ / kutlama gibi kısa bilgi verir.
- Orijinal futbol taraftar gol/final ses yolu korunur; beraberlikte bitiş sevinç sesi eklenmez. Yeni fon/ambiyans/düdük yok.

## Doğrulama

- Pure presentation unit: iki kazanan, beraberlikte anında kart ve sıfır kutlama, tam çubuk dönüşü, bounded slide, fizik verisinin değişmemesi, tam seek ve isimli TR/EN şut/kurtarış/blok PASS (`presentation-tests.json`).
- Üretimdeki kamera fonksiyonları gerçek Three.js kamera/matrisleriyle12kombinasyonda (iki gerçek kazanan × üç açı × iki oran)60Hz bütün maç boyunca çalıştırıldı. Adım<.7m, açı<.025rad, ivme farkı<.12m ve tam seek PASS. Bu sayısal matris testi, on iki GPU filmi iddiası değildir (`camera-tests.json`).
- Gerçek Chromium/SwiftShader: seedlerden doğal ev galibiyeti1–0, deplasman0–1, beraberlik0–0 bulundu.22gerçek yüz yüklü. Gerçek bel/şaft sapması<1e-8m; rakip oyuncular kutlamaz, doğru taraftar takımı ve gerçekten değişen instanced seyirci pozları; geri sarma aynı matrisler; kazanan isimleri/taraftar etiketi,3.8s sonrası sonuç ve beraberlik+0.01s anında kart PASS. Kayıtlı fizik aynı (`finale-browser.json`). Gerçek PNG ekranları incelendi, yalnız küçük WebP'ler saklanır.
- Kutlamanın1.4s anından stüdyonun yazılım kodlayıcısıyla gerçek1.3× H2641080×1920/60FPS MP4 (7video karesi,6AACpaketi) üretildi ve yeniden çözülüp görsel kontrol edildi (`video-probe.json`). Bu kısa QAkesitidir, tam uzunlukta/telefon/GPU sertifikası değildir.
- Son PHP: V279 ve V280 fixture'larında kimlik/GET/base/documentroot/symlink/new-file/canonical overwrite/özel yedek/partial rollback/566hash/selfdelete PASS; gerçek HTTP+Chromium form/CSP PASS. Üretici özel yolları reddeder (`installer-279.json`, `installer-280.json`, `installer-browser.json`, `generator-tests.json`).
- Genel100kontrolün tamamı PASS (`full-suite.json`). Yeni sunum testinin eşik kontrolündeki kayan nokta karşılaştırması düzeltildi ve yalnız o test tekrar çalıştırıldı; diğer99kontrol ilk genel çalışmada geçti. Kamera12senaryo ve gerçek final tarayıcı kontrolleri ayrıca PASS.

## Kurulum

Canlı `build.php` çalışma sırasında **279/filesMatch:true** idi. Bu nedenle paket V279 üzerine **V280 düzeltmelerini de içerir**; kullanıcı önce V280 kurmak zorunda değildir. Aynı paket V280 üzerine de test edildi.

1. `next90-update-v281.zip` dosyasını `public_html` içine yükleyip **aynı klasöre** çıkarın. Tek kök PHP,0644.
2. Sitenizin `/next90-update-v281.php` adresini açın, sohbetteki **yeni V281 özel kodunu** yapıştırıp **Güncellemeyi uygula** düğmesine basın.
3. Başarıda `build.php`:281/filesMatch:true. Kurucu kendini siler. ZIP sonra silinebilir.

Asıl dosyalar kendi adlarının üzerine yazılır; `(1)` kopyası oluşturulmaz. Eski değişen dosyalar webroot dışında özel yedeklenir; hatada geri alınır. Bilinmeyen dosyalar/modeller/kitler/özel veri silinmez. Anahtar GitHub'da yok, PHP yalnız SHA256 özetini taşır. Main push canlı kurulum değildir.

Gelecek ajanlar: `AGENTS.md` kalıcı küçük PHP yöntemi sürer. Kurulu sürüm ardışık değilse testlerde de `NEXT90_UPDATE_BASE=<kurulu-sürüm>` kullanılır. Örnek:

```
node tools/make-hostinger-update.cjs --base 279 --landing foosball.html --out docs/ai/research/foosball-v281
NEXT90_UPDATE_BASE=279 NEXT90_UPDATE_DIR=/workspace/football/docs/ai/research/foosball-v281 node tests/hostinger-update.cjs
NEXT90_UPDATE_BASE=279 NEXT90_UPDATE_DIR=/workspace/football/docs/ai/research/foosball-v281 node tests/browser-hostinger-update.cjs
```

Özel kod yalnız `/tmp/next90-v281-install-key.txt` dosya bağlantısıyla kullanıcıya verilir; stdout veya kamuya açık URL'ye yazılmaz. Hashler/boyut `delivery.json`.
