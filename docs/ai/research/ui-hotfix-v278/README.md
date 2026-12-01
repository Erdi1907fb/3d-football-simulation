# V278 · araba tabelası / ayak basketbolu taraftarı / kolay güncelleme

## Değişiklikler
- CarBall HUD: ev/deplasman sırası aynı; logo, ad ve skor bağımsız, kesişmeyen hücrelerde. Gerçek Canvasölçüsüyle yazı küçültülür, çok uç isimlerde son çare üç nokta; yatay sıkıştırma yok. Dikey skor bandı Reelsgüvenli alanında; yatayda saat/rozet artık ekran dışına düşmez. Atlético de Madrid tam adı korunur. Skor, replay ve maç saati mantığı değişmez.
- Ayak basketbolu: final reactionAgeartık sabit2değil gerçek ilerleyen final zamanı. Kazanan kendi tarafına gider, yürürken hareket yönüne bakar, sonra yumuşak dönerek kendi taraftarlarına el kaldırır. Sadece gerçek kazanan kutlar; beraberlikte uydurma kazanan yok. Sonuç kartından önce görünür kutlama penceresi. İki tarafta toplam48yakın seyirci; mevcut oyunun spectatorgövdesi ve o tarafın seçilmiş gerçek forma renkleri. Puan ve finalde zıplama, alkış, kollar/atkı hareketleri deterministik ve geri sarılabilir; kamera oyuncularla ilgili taraftarı birlikte çerçeveler. Uzak ana tribün de ilerleyen ortak reaksiyon saatini alır. Atış/puan/fizik/analiz verisi değişmez.
- Her girişin önbellek sürümü278. Sahne dosyaları kopyalanmaz.

## Hostinger kurulumu — tek kurucu
1. `next90-update-v278.zip` dosyasını `public_html` içine yükleyip çıkarın. İçinden yalnız `next90-update-v278.php` çıkar.
2. Sohbetteki özel kurulum kodu dosyasını indirin. `.../next90-update-v278.php` sayfasını açıp dosyadaki tek satırı kod alanına yapıştırın. Kod kamuya açık ZIP/GitHubiçinde değildir. Alternatif fragmentkodlu bağlantı desteği test edilmiştir; kodun sohbet metnine dökülmesi otomatik güvenlik kontrolünce reddedildiğinden teslimat özel dosya bağlantısıyladır.
3. **Güncellemeyi uygula** düğmesine basın. V278/doğrulandı mesajını bekleyin. Esas HTML/JS/PHPdosyaları üzerine yazılır; `(1)` kopyası kullanılmaz/oluşturulmaz. Başarılı PHPkurucusu kendini siler. ZIP’i sonra silebilirsiniz.
4. Başarı sayfasındaki araba/ayak basketbolu bağlantıları yeni `build=278` ile açılır. `build.php` sonucu `build:278,filesMatch:true` olmalı.

V276/V277tam kurulumu gerekir. Farklı/eksik diğer kod dosyaları ön kontrolde bildirilir ve hiçbir kanonik dosya değiştirilmez; bilinmeyen eski dosyalar sessizce silinmez. Model/yüz/forma görselleri ve `data/private` korunur. Önceki değişen dosyalar `public_html` dışında `.next90-backups/v278-*` altında tutulur. Yerel bilgisayarda PHPkurucusunu çalıştırmayın; PHPaçabilen Hostingersunucusunda açılır. Dosya indirmek için tüm1,2GBpaket gerekmez.

## Doğrulama
- `node tests/ui-hotfix.cjs`: iki oran/safealan, çok uzun adlar, iki farklı gerçek kazanan, yürüyüş→dönüş→kutlama, ilerleyen taraftar saati/pozları, geri sarma ve gerçek skor PASS.
- `node tests/browser-ui-hotfix.cjs`: gerçek Chromium/SwiftShader sahnesinde48yerel seyirci, kazanan/diğer taraf reaksiyonu, farklı karelerde gerçek root/kol hareketi ve aynı zamana dönüşte aynı poz; kazananların taraftara bakması; Barcelona–Atléticodikey/yatay gerçek görüntü. Canvas265takım adı ölçüm taraması; tarayıcı hatası0. `browser.json`. Ek gerçek font taraması: iki oran × iki ad hücresi ×265takım =1060kontrol, taşma0; yalnız2çok uzun adın iki kopyasında üç nokta gerekir (`font-sweep.json`), Atlético tam görünür.
- `PATH=/tmp/football-tools:$PATH node tests/hostinger-update.cjs`: yanlış anahtar/GETsalt okunur/eksik kurulum/symlink reddi; kanonik dosya üzerine yazma; ortada tetiklenmiş renamehatasında geri yükleme;561özet, model/özel veri koruma, özel yedek ve kurucunun kendini silmesi PASS. Bu sürüme özel dağıtım testi genel test listesine eklenmez.
- `node tests/browser-hostinger-update.cjs`: gerçek PHPHTTPsunucusu + Chromium; fragmentkodunun otomatik dolması/adresten silinmesi, normal formPOST, kurulum sonrası fiziksel kurucu silinmesi, `build.php`278/filesMatchtrue. PHPgeliştirme sunucusu silinen yolu index.php'ye yönlendirdiğinden404beklenmez. `installer-browser.json`.
- Genel test paketi: V278 **98/98 PASS**, son uzun11v11motor testi122.1s. `full-suite.json` / `full-suite.log`. Son güvenli alan ayarından sonra ui-hotfix/footbasket/kurucu testleri de yeniden geçti;561manifest özeti true.
- Gerçek görüntüler: `basket-fans.webp`, `car-portrait.webp`, `car-landscape.webp`. Ekran görüntüsünün WebPkopyaları; yeni varlık/model yok.

Bulut yazılımsal WebGLkontrolüdür; gerçek telefon/GPUve bütün uzunMP4'ler bu hotfixte tekrar kaydedilmedi. Ön izleme veMP4aynı drawyolunu kullanır; ortak video/ses motoru değiştirilmedi. Mainpush, kullanıcı Hostingerkurulumunu yapmadan canlı dağıtım sayılmaz.
