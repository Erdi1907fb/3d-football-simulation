# V274 — planlı hava vuruşları ve kişisel takım araçları

Base V273 `7e1f311`. T-416. V273 yakın kamera planları, net27pxsürücü isimleri,21video hızı, fiziksel goller, duvar sürüşü, kale çıkışı, gerçek sürücü yüzü/forma ve maç saati korunur.

## Oynanış

Yüksek top artık yalnız rastgele zıplama tepkisi değildir. Mevcut top fiziğinin gelecekteki örneklerinden yükseklik, yatay erişim, kalkış açısı, kalan boost ve varış zamanı uygun olan kesişim seçilir. Bir takımdan aynı anda en fazla bir **planlı hava pilotu** ayrılır; diğerleri destek/son adam yerleşimini sürdürür. Alçak top zıplamaları/taklaları ve duvar çıkışları ayrıca kalır; bu kural hiçbir şekilde bütün arabaların havaya çıkmasının yasak olduğu anlamına gelmez.

Pilot varış süresine göre hız hatasından itki yönü üretir, gerçek boost tüketir; temas penceresi geçince boost'u bırakır ve iner. Gravity/boost dengesindeki fazladan yapay yukarı kuvvet kaldırıldı. Hava hitbox'ı gövdenin gerçek pitch/yaw yönelimine uyar. Zemin/duvar/tavan sınırları aynı çözücüde kalır. Topa son dokunan araba kısa süreli rol önceliği bırakabilir; daha uygun arkadaşı atağa katılır. Son savunmacı hava pilotunun ardından yeniden seçilir.

Gol sonrası boost kapanır, arabalar aynı fizik ile süzülür/iner; havada donmuş araba görüntüsü kaldırıldı. Bu sırada saat donuk kalır. Kazananların drift/arabadan çıkma bölümünden önce inişe zaman verilir. Santra yerleşiminde fiziksel hız, sıçrama/takla durumu ve yön eksenleri gerçekten sıfır hız/yeni yöne döner. Gol kararı, kredi, puan ve aktif süreyi zorla değiştiren bir düzeltme yoktur.

## Görünüm

`carball-visuals.js` özgün, küçük model üreticisidir: eğimli cam/kabin, ayrıntılı jant/lastik, ışıklar, kanat, tampon/alt parçalar, seçilen forma renkli boyalı spor coupe. Kaputta ve yanlarda mevcut gerçek kulüp arması; tavanda ve arkada seçilen oyuncunun adı/numarası. Arma görseli yüklenince araç oluşturulur; yeni amblem çizilmedi. İç/deplasman/alternatif renkleri araçta ve gerçek kutlama oyuncusunda aynı seçime bağlıdır.

Top32gerçek panel (12beşgen,20altıgen), eğimli birleşim kenarları, ince koyu aralık, deri mikro yüzeyi ve aynı fizik yarıçapıyla döner. Panel mesh'i6.660üçgen; yeni dış model/doku arşivi yok. Çift turbo nozulu, mavi-beyaz itki ve kayıtlı geçmiş konumlardan kısa izler eklendi. Efektler kare geçmişinden birikmez; geri sarma/export aynı zamanda aynı görünümü verir.

[Ön/arma](front.png) · [Arka/ad-numara](rear.png) · [Top](ball.png) · [Fiziksel hava mücadelesi](aerial.png).

## Ücretsiz kaynak/asset incelemesi

- [RocketSim](https://github.com/ZealanL/RocketSim): C++/WASM fizik referansı. Kendi arena verisi/derleme ve uyarlama gerektirir; bu güncellemede taşınmadı.
- [RLUtilities](https://github.com/samuelpmish/RLUtilities), `develop`: geliş/varış zamanı, hedef pozisyon ve uygulanabilirlik arayüzleri incelendi. C++/Python ve artık aktif bakımı olmayan proje. Kaynak kopyalanmadı; mevcut metre/60Hzmotorumuzda özgün erişim/itki hesabı yazıldı.
- [RLBot Python example](https://github.com/RLBot/RLBotPythonExample): top öngörüsü ve sürüş hedefi için referans; orijinal oyun/framework gereksinimi nedeniyle doğrudan web bağımlılığı yapılmadı.
- [Kenney Car Kit](https://kenney.nl/assets/car-kit): ücretsiz CC0,45varlık, paket önizlemesi incelendi. Daha oyuncak tarzındaki genel taşıtlar yerine seçilen formaya uyarlanabilir özgün spor gövdesi kullanıldı. İndirme-link isteği403döndü; paket dosyası alınmadı.
- [Poly Haven Football](https://polyhaven.com/a/football): ücretsiz CC0/Amal Kumar. Sayfaya gömülü dosya listesi ve açıklaması incelendi; yıpranmış/şişik ve sönük iki model, modele özgüUVve dokular. Temiz maç topu için bu varlık aktarılmadı; özgün32panel üretildi. API403verdi, sayfanın açık metadata'sı erişilebildi.

Yeni üçüncü taraf motor/model/doku veya büyük bağımlılık eklenmedi. Mevcut yüz/forma/arma varlıkları aynı kaynaklardır. Lisans/üretim kaydı ASSET-LICENSES.md içinde.

## Doğrulama ve sınırlar

- `full-suite.json`:94/94Node/PHP PASS. Genel paketin ardından gol sonrası iniş/santra sıfırlaması tamamlandı; ilgili carball, recovery/clock, aerial ve kamera testleri **son kaynakta tekrar PASS**. İlk genel paket ile son hedefli aşama aynı şey diye sunulmuyor.
- `aerial-matrix.json`:1v1–5v5×6sabit seed,30maç.454planlı kalkış,311gerçek yükselmiş hava teması;173.688araba örneğinin8.660'ında serbest uçuş>2m, yaklaşık%4,99. Hava boost'u3.252örnek; V273aynı test tanımında5örnekti (maçların doğal süre/sonuçları değişebilir). Goller45, V273örnekleminde49; skor kotası/özel kazanan seed seçimi yok.
- `recovery-clock.json`:30maç, en uzun düşük hızlı kale bekleyişi0,75sn; oyun dışı saat ve102sürücü–park etmiş araç finali ayrım kontrolü PASS. Örnekler her olası seed için kusursuzluk ispatı değildir.
- `camera-projection.json`:son kaynakta5biçim×2seed×3kamera yakın top/ilgili araba kadrajı, aynı zamana geri sarma ve minimum medyan araba büyüklüğü PASS. Uzak savunmacı bütün sahaya açılmayı zorlamaz.
- `browser.json`: gerçek Chromium/SwiftShader,5biçim×3kamera, gerçek kamera üzerinden minimum80pxmedyan yakın araba genişliği,3forma çeşidi, araç arma pikselleri ve doğru ad/numara,32panel top ve mevcut hız kontrolü PASS. Bu aşama son gol-sonrası/santra değişikliğinden öncedir; değişmeyen görsel model ve canlı oyun yolu için kanıttır.
- `mp4-action.json`:0,6snkısa hava aksiyonu kesiti,1080×1920/60FPS/H.264/36kare, ffmpeg decode PASS. Sessiz kesit; tam uzun maç, yeni ses denetimi veya gerçek mobil/GPU performansı iddiası yok.
- Son gol sonrası fizik/santra için ayrı gerçek tarayıcı denetimi `browser-settle.json` PASS: gol molasında boost kapalı, arabalar süzülüyor, sahne koordinatları kayıtla eşleşiyor; saat donuk ve santra hızı sıfır. Modellerin4yakın görüntüsü gerçek kayıtlı pozlardan alınmıştır; sahneye konulmuş yeni sonuç veya temsili takım forması değildir.

Aylık araştırması ayrı [plan belgesindedir](../aylik-plan-v274/README.md); yeni mod kodlanmadı. Korunan11v11tahmini, oyuncu kaynak verileri ve yüz arşivi değiştirilmedi. Main push Hostinger dağıtımı değildir.

## Küçük kurulum paketi

`next90sim-v274-update-from-v272-v273.zip` mevcut V272veyaV273üzerine aynı adlı dosyaları günceller; yüz/forma/veri klasörleri yeniden yüklenmez veya silinmez. Her iki base manifestine uygulandığında tüm549V274runtimehashi eşleşir. Liste ve SHA256 `update-package.json` içindedir. `public_html` köküne çıkarılır; `build.php` build274/filesMatch=true doğrular.
