# V273 — yakın araba futbolu yayını ve okunabilir sürücüler

V272 `6fd974a` üzerine, kullanıcının uzak kamera ve bulanık isim geri bildirimi. Sürüş/arena/top ölçekleri, kayıtlı fizik ve sonuçlar değiştirilmedi.

Üç kamera artık bütün uzak arabaları aynı kareye sokmak yerine topu ve yakın mücadeleyi izler. `carball-camera.js` 1v1–5v5 arena ölçülerinden bağımsız, biçime göre küçük mesafe farklarıyla yakın yayın/yan/kuşbakışı planları hesaplar. Yakındaki kale bölümü hesaba katılır; uzaktaki savunmacı veya topun diğer tarafındaki uzak direk tüm sahaya açılma zorunluluğu doğurmaz. Bu nedenle uzaktaki arabalar doğal olarak kadraj dışında kalabilir. Aksiyon seçimi, hedef ve zoom önceden maç zamanında yumuşatılır; ileri/geri sarma ve MP4 aynı planı kullanır. Topun yüksekliğine göre gereken alan korunur. Maç sonu yakın kutlaması ve gol tekrarları korunur.

Bulanık küçük 3D isim sprite'ları görünmez; seçilen gerçek sürücü adı/numarası 1080p tuvalinde keskin 27px metinle çizilir. Takım rengi, koyu zemin, etiket çakışmalarında yer değiştirme ve bağlantı çizgisi vardır. İsimler kamerayla küçülmez. Ön izleme de dışa aktarma gibi 1080×1920 çizer (CSS ekrana sığdırır).

Video hızı oynatıcının hemen altında, MP4 düğmesinin üstündeki ayrı kutudadır. 1,0×–3,0× arasında **21 seçenek, 0,1× adım**; Türkçede 1,1×/1,2×/1,3×, İngilizcede 1.1×/1.2×/1.3×. Her seçenekte yaklaşık indirme süresi; düğmede seçilen hız bulunur. Önceki 7 seçenekli liste kaldırıldı. Aynı kaydın zaman ölçeği değişir; seed, fizik, skor değişmez. Hazırlama/export sırasında seçim kilidi korunur.

## Kanıt

- `full-suite.json`: **93/93 Node/PHP PASS**. `build.json`: build273, filesMatch=true (548dosya).

- `camera-projection.json`: 5 biçim × 2 tohum × 3 kamera; 7.140 oyun karesi, 22.917 top/yakın mücadele izdüşümü, sınır dışında 0. Yakındaki arabanın 1080p yatay görünür büyüklüğü için her serinin medyanı 110–182px. Yüksek top/dağılmış mücadelede kamera gerektiği kadar açılabilir; bütün olası tohumlar için kusursuzluk iddiası yok.
- `browser.json`: gerçek Chromium/SwiftShader, 5 biçim × 3 kamera ve her açıda okunabilir isim kontrolleri PASS; 21 hız seçeneği, 1,1× düğme etiketi ve hızın skor/kare kaydını değiştirmemesi PASS. Ortak forma/yüz sistemindeki veriler değişmedi; bu çalışmada 3 forma çeşidi tekrar taranmadı.
- `mp4-speed.json`: aynı sessiz0,6snkaynak 1,1×ile33kare/0,55sn,1,3×ile28kare/0,4667sn. İkisi de1080×1920/60FPSH.264; ffmpeg decode PASS. Tam uzun video testi değildir.
- Hız kutusu görseli ilk görsel kontrolden (normal hız); son1,1×/1,3×çıktı ölçümleri yukarıdakiJSONraporlarındadır.
- [Yayın](broadcast.png), [5v5 yan açı](5v5-side.png), [Hız ayarı](speed-controls.png).

Tam uzun maç MP4'ü veya fiziksel telefon/GPU performansı sertifikalandırılmadı. Ön izleme artık 1080p olduğundan düşük güçlü cihazlarda kare hızı farklı olabilir; çıktı çözünürlüğü düşürülmez. Main güncellemesi Hostinger'a dosya yüklemesi değildir. Ortak yüz/forma arşivi, korunan 11v11 tahmini ve sunucu veri akışı değişmedi.

## Hızlı güncelleme paketi

`next90sim-v273-update-from-v272.zip` mevcut **V272 üzerine** yalnız değişen yayın dosyalarını içerir; tam kurulum değildir. Yüz/forma/veri klasörlerini silmeden `public_html` köküne çıkarılıp aynı adlı dosyalar güncellenir. `build.php` build273/filesMatch=true doğrulamalıdır. V272 manifesti üzerine ZIP uygulandığında V273’ün548çalışma dosyasının tamamı SHA256 ile eşleşir. ZIP içindeki bütün değişen çalışma dosyaları release manifest SHA256 değerleriyle doğrulandı; liste/hash `update-package.json` içinde.
