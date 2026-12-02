# V284 · Hava seçimi, langırt akışı, ayak basketbolu tribünü

## Kullanıcıya teslim

`next90-update-v284.zip` yalnız bir PHP dosyası içerir; yaklaşık 399 KiB. Model/forma/yüz paketini yeniden yüklemek gerekmez. Canlı sitede V283 / filesMatch=true okundu. Paket V283 tabanlıdır; main push canlı Hostinger kurulumu değildir.

1. ZIP'i `public_html` içine yükle ve **orada çıkart**. İçindeki dosya kökte `next90-update-v284.php` olmalı.
2. `https://darkgreen-penguin-901774.hostingersite.com/next90-update-v284.php` adresini aç.
3. Sohbette özel dosya olarak verilen yeni V284 kurulum kodunu gir; **Güncellemeyi uygula** de.
4. V284 / dosyalar doğrulandı mesajı gelince yeni sayfayı aç. Kurucu aynı kanonik dosyaların üzerine yazar; `(1)` kopyaları üretmez ve başarıda kendini siler.

Özel kod GitHub'a, bu ZIP'e veya URL'ye yazılmaz. Eski V283 kodu kullanılmaz. `delivery.json` PHP/ZIP SHA256 ve boyutlarını tutar. Config/özel veri ve büyük modeller değişmez. Kurulum öncesi doğrulama, özel yedek, kısmi hatada geri dönüş ve sembolik bağlantı engeli korunur.

## Değişen davranış

- **Seçili hava doğru kalır.** Japon Kale'nin hazır olduktan sonra yerel seçimin üstüne ortak tercihi yazması giderildi. Diğer açıkça hava verilen sahneleri ortak tercih değiştiremez. Normal 11v11/penaltı/FK tercihi sayfa kapsamlı v2 anahtarında saklanır; eski global kar kaydı taşınmaz. Render-recipe hava değişimi dropdownu da günceller.
- **Hava değişimini durmuş karede de görürsün.** Eski kar çizimi/breath/debris kalmaz. Fizik içeren yeni hava için eski kayıt ve indirme hazırlığı geçersizleşir; yeniden Hazırla gerekir. Kapalı bowling salonu açık atmosferde kalır.
- **Kar görüntüyü kapatmaz.** Yüksek kamerayı takip eden dikey kar hacmi yerine zemin/masa üstüne bağlı yağış, en fazla9px taneler ve yakın tane sönümü kullanılır. Sis sahayı beyazlatmaz: doğrusal kar140–en az360m, yağmur85–en az265m; üstel sis yoğunluğu da sınırlı. Çizgi/çim/taraftar kontrastı korunur. Karda topun beyaz panelleri turuncu; açık havada orijinal malzeme geri gelir. Çözünürlük/AA/kamera kalitesi azaltılmaz.
- **Langırt boş döngüyü keser.** Aynı iki çubuk arasında ABA döngüsü1.5s veya son gerçek oyuncu temasından1.45s üstünde boş uçuş, mevcut kısa açık yeniden başlangıç yoluna girer. Gerçek kale uçuşunun son.45s kısmı korunur. Canlı topa gizli kuvvet, gol kotası, sonuç araması yok. Final fiziği o andaki açıda durur; sunum kutlaması bundan hareket eder, tam dönüş sırasında hedef yuvarlama sıçraması olmaz.
- **Ayak basketbolunda tribün seçimi:** tarafsız/eşit,1.tarafın stadı/ev sahibi çoğunluğu,2.tarafın stadı/deplasman çoğunluğu. Yakın48seyircide dağılım24/24,36/12,12/36. Renkler gerçek takımdan, yön fiziksel bölümden, kutlama gerçekten sayı alan/kazanan taraftan gelir. Aynı orijinal oyun tezahüratı taraftar payına göre daha güçlü/zayıf çalar. Preview ve MP4 aynı eventgain değerlerini kullanır. Beraberlikte galip tezahüratı yok; yeni sürekli fon sesi eklenmez.

## Ölçülmüş kontroller

105Node/PHP kontrolü geçti:104tam paket + paket çalışırken kaydedilen yeni72senaryolu progress kontrolü ayrı çalıştırıldı. İlk final-açı regresyonu düzeltildi, presentation kontrolü yeniden geçti. Koşu ayrıntısı full-suite.json/supplementalRuns alanında korunur.

-72langırt senaryosu: üç hava × üç diziliş × sekiz seed ×60aktif saniye. En uzun temassız canlı süre1.6333s.240ikili-döngü,678uzun temassız yeniden başlatma yolu gerçekten çalıştırıldı. Gerçek skor ve final açısı korunur (`progress.json`). Bu örneklem ölçümüdür; bütün olası tohumlara mutlak sıfır hata garantisi değildir.
-24akış örneği: en uzun yavaş durum.775s, sabit1.4×1.4×.30m hacimde.867s (`flow.json`).
-120senaryo/90aktif saniye:5tane0–0,25tane toplam1gol,63tane3+gol,18tane5+gol; maksimum toplam9, ortalama2.8gol. Düşük skorlar hâlâ mümkün; runtime skor seçmez (`variety.json`).
-10Node/Chromium kaydı: bütün temas konum/hızları, çubuk açıları, goller ve skorlar birebir (`parity.json`).
-Gerçek tarayıcıda12sayfa: eski global Snow varken başlangıç açık; yerel seçimin ortak tercihten etkilenmemesi; Snow→Clear parçacık temizleme; normal11v11/penaltı/FK/üst direk/karşı karşıya programatik tercih-dropdown eşitliği (`weather-crowd.json`).
-Lig/kupa stüdyosundaki five/carball/footvolley/penalties/eleven gerçek sahnelerinde Snow hazırlanır, seçim Clear olduğunda sahne/parçacık temizlenir ve eski fizik/export devre dışı kalır (`competition-weather.json`).
-Ayak basketbolunda üç tribün seçeneğinde aynı seed/oyuncularla skor5–7 ve analiz imzası2268640235 aynıdır. Gerçek Galatasaray kazananı için kutlayan yakın taraftar sayısı sırasıyla12/36/24; final gain.34/.62/.48. Atış/analiz değişmez.
-Yüksek kamera dahil langırtın üç gerçek kar görüntüsü,140–360m sis, turuncu top ve Clear'a tam dönüş (`snow-visibility.json`). Görseller `.webp` olarak küçültülmüştür.
-PHP kurucu: GET salt-okunur, yanlış kod/kök/sürüm/hash/symlink engeli, kanonik overwrite, özel yedek/rollback, modelleri koruma ve selfdelete. Gerçek PHP HTTP/Chromium formu da geçti. Üretici özel kodu artefakta koymaz (`installer.json`, `installer-browser.json`, `generator.json`).

Yazılımsal Chromium/WebGL kontrolüdür; fiziksel telefon/GPU ve tüm uzun MP4 filmleri yeniden denenmiş sayılmaz. Tam test sonuçları `validation.json` ve kök `tests/summary.json` içindedir.
