# V280 · Dev Langırt görüntü ve akış düzeltmesi

V279 üzerine küçük PHP güncellemesi. Canlı `build.php`, hazırlık sırasında 279/filesMatch:true olarak doğrulandı. Yeni model/forma/yüz paketi yok; mevcut varlıklar korunur.

- Kameranın dönmekte olan figür başlarına bakarak anlık zoom yapması kaldırıldı. Sabit koruma hacimleriyle 30 Hz kamera planı, hedef/yön yumuşatması, mesafe zarfı ve 60 FPS zaman interpolasyonu; aynı seek aynı kameradır. Taktik/yakın/kale arkası ve iki oran korunur. Çözünürlük değişmez.
- Zemin boyası katmanı tabla yüzeyinden ayrıldı; çubukların keskin speküler parlaması azaltıldı. Native 1080p ve antialias korunur. Top görsel çapı %18 daha büyük, alt yüzeyi zemine oturur; ortak fiziksel yarıçap aynı kalır.
- Top kale arkasına çarpınca sertçe oyun alanına geri çıkmaz. Düşük sekme ve file sönümü, görünür yerel file esnemesi ve 2.8 saniye gol görünümü. Kamera kale ağzı ve arka cebi beraber hesaba katar. Son düdükle aynı adımdaki golün file beklemesi de tamamlanır.
- Masa orta çizgide45mm, yan kenarlarda13.5mm yükselen hafif taçlı geometri kullanır. Fizik ve çizilen geometri aynı `floorHeight` fonksiyonudur; çubuk yüksekliği de buna uyar. Ortak BallAero üzerine yerçekimi, düşük yuvarlanma direnci ve yalnız bu yüzey için sıfır mikro-hız durma eşiği. Diğer modlarda varsayılan .02m/s eşik değişmez.
- Yavaş veya dar alanda tekrarlı sıkışan top yaklaşık0.8–1s içinde kısa, görünür yeniden başlangıca geçer; saat durur. Dışarıda .35s + servis .45s, uzun boş bekleme yok. Gizli kaçış itkisi, sonuç kotası veya zorlanmış kazanan yok.
- Türkçe menü ve tabla: LANGIRT ARENASI. İngilizce: FOOSBALL ARENA. Gereksiz diziliş/11oyuncu/fizik açıklaması video alt bandından kaldırıldı. Kadro ayarları/analiz paneli korunur.

## Doğrulama

- Final ünite: 64 diziliş eşleşmesi, gerçek boot/şaft/duvar/gol, iki kalede30m/s topun filede kalması, iki yarıda serbest topun eğimle yuvarlanması, kısa saat-duran restart, takas, seed ve korunan haftalık veri PASS (`unit.json`).
- Node/Chromium10senaryo, tüm temas durumları birebir PASS (`parity.json`).
- Üç kamera × iki oran, maç boyunca60Hz örneklenen kamera sürekliliği/hareket ivmesi ve tam seek PASS. Adım<.7m, açı<.025rad, ivme farkı<.12m; gerçek ölçümler `browser.json` içinde. 22gerçek kafa/forma, altı gerçek ekran, takas/numara, haftalık payload ve analiz korunumu, yeni seed, EN ve kar PASS. Gol+0.08…2.5s kadraj ve cep kontrolü PASS.
- Son seyrek/.38şeffaf file malzemesiyle ayrıca yeni gerçek tarayıcı kurulumu ve üç gol karesi PASS (`goal-visual.json`). Görüntüler elle incelendi. Sadece malzeme görünümü olan son düzeltme kamera/fiziği değiştirmez.
- Gerçek stüdyo yazılım kodlayıcı seçimiyle1.3× MP4: H2641080×1920/60FPS,6kare +AAC, dosya tekrar çözüldü; ses sıfır değil (`video-probe.json`, `audio-check.json`). Bu sınırlı0.1sçıktıdır, tam maç render sertifikası değildir.
- Son PHP paketi: kimlik/GET/base/documentroot/symlink/canonical overwrite/özel yedek/partial rollback/565hash/selfdelete ve gerçek HTTP/Chromium form PASS. Üretici6özel yolu reddeder (`installer-tests.json`, `installer-browser.json`, `generator-tests.json`).
- Genel99/99test paketi PASS (`full-suite.json`). Son mode-only gol-bitiş ve görsel düzeltmelerinin ardından özel unit/parity/tarayıcı doğrulamaları ayrıca PASS.

Bulut Chromium/SwiftShader ve sınırlı gerçek MP4 kontrolüdür; fiziksel telefon/GPU veya tam uzunlukta bütün çıktı kombinasyonları sertifikası değildir. Genel paketten sonra yapılan son küçük gol-bitiş düzeltmesinin özel fizik/parity kontrolü tekrar çalıştırıldı. Ekran görüntüleri gerçek uygulamadır. Büyük PNG/MP4 denemeleri repoya eklenmez.

## Kolay kurulum

1. `next90-update-v280.zip` dosyasını `public_html` içine yükleyip **aynı klasöre** çıkarın. Tek dosya `next90-update-v280.php`.
2. Sitenizin `/next90-update-v280.php` adresini açın; sohbetteki **yeni V280 özel kodunu** yapıştırın, **Güncellemeyi uygula** düğmesine basın.
3. Başarıda kurucu kendini siler. Dev Langırt bağlantısını açın. `build.php`: 280/filesMatch:true.

Dosyalar kendi gerçek adlarının üzerine değiştirilir; yeni `(1)` kopyası oluşmaz. Eski değişen dosyalar webroot dışına özel yedeklenir. Hata halinde geri alınır; bilinmeyen kopyalar, modeller ve özel config/veriler silinmez. Anahtar GitHub'da yoktur; PHP yalnız SHA256 özetini içerir. Main push canlı Hostinger kurulumu değildir.

## Claude'a aktarılacak talimat

> AGENTS.md’deki kalıcı küçük Hostinger güncelleme yöntemini uygula. Önce canlı build.php sürümünü kontrol et. İşleri test edip main’e push et; tools/make-hostinger-update.cjs ile o kurulu sürümün üzerine yalnız değişen dosyaları içeren yeni sürüm PHP kurucusu üret. Tek kök PHP içeren küçük ZIP, yeni özel kod dosyası ve çalıştıracağım adresi ver. Kurulum/rollback ve gerçek tarayıcı testlerini yap. Model paketini yeniden yükletme; anahtarı GitHub'a koyma.

`CHANGELOG.md` yalnız geçmişi yazar. Yöntemi sürdüren asıl parçalar `AGENTS.md`, `tools/make-hostinger-update.cjs`, `tools/deploy/hostinger-update.php.in`, manifestler ve installer testleridir. Sonraki sürüm için yeni kod/kurucu gerekir; eski PHP tekrar kullanılmaz.

## Görüntüler ve paket

[Yakın oyun](foosball-play.webp) · [Yatay yayın](foosball-landscape.webp) · [Son file ve gol](foosball-goal.webp). Bunlar gerçek Canvas ekranlarıdır.

[PHP güncelleme ZIP’i](next90-update-v280.zip): 158250 bayt (~155 KiB), tek kök PHP/0644. Tam hashler `delivery.json`.
