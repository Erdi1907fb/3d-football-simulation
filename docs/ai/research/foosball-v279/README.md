# V279 · Dev Langırt / Giant Foosball

Ayrı masa arenasında 11v11 takım kapışması. Gerçek ortak oyuncu gövdeleri/kafaları/formaları ve BallAero, VideoCore, Weather, ResultCard, CelebrationPack, CarBallCrowd yeniden kullanılır. Tam futbol sahasının ortasına başka bir saha koyulmaz. Yeni model indirmesi yok.

## Oyun ve seçimler
- Sekiz diziliş:4-3-3/4-4-2/3-5-2/3-4-3/4-2-3-1/4-1-4-1/5-3-2/5-4-1. Kaleci ve her hat bir çubuk; takım başına4veya5çubuk. Deplasmanın sol/sağı kendi hücum yönüne göre aynalıdır.
- Takımın XIvebench havuzundan11seçim. Slot etiketleri sol bek/stoper/kanat/santrfor vb. Diziliş değişince seçilen11korunur. Dolu oyuncuyu seçmek iki slotu karşılıklı değiştirir; özel numara oyuncuyu takip eder. Kaleci slotu dahil tüm takım havuzu seçilebilir; kaleci slotu kaleci formasını giyer.
- Otomatik/ev/deplasman/alternatif kit,30–300aktif saniye, eşit/ev/deplasman çoğunluklu tribün, açık/yağmur/kar, yakın yayın/kale arkası/taktik,9:16/16:9,21hız1–3×(0.1adım), süre/hız etiketi, cihaz/ses/yazılım kodlayıcısı/iptal/kaydet/paylaş.
- Eğlence Arenası ve haftalık maç sekmesi. Güncel fixtureXI/bench ithal edilir; korunan maç analizi ve sessionpayload'a geri yazılmaz. Model nitelik/mevki/reyting ağırlığıdır, doğrulanmış langırt olasılığı iddiası yok. Yeni/boş kod yeni kaydı üretir; aynı kadronun veri analizi korunur. Yeni kodun her seferinde farklı nihai skoru garanti edilmez; skor kotası yok.

## Fizik ve görünüm
- 30×18mmasa,2.2myükseltilmiş tabla,4.4×1.65mkale açıklığı ve1.8mkale cebi. Dönüş merkezi1.08m; oyuncu kökü çubuk/figür açısına bağlıdır, x/yserbest koşu yok. Zboyunca sınırlı/ivmeli kayma, tam360dönüş, karşılıklı hatlar ve mekanik kulplar/yataklar.
- BallAero240Hz; yuvarlanan topta continuousGround/sentetik yüzey direnci, gerçek hareketten top dönüşü. Ayak önü yatay vuruş yapar; figür gövdesi/metal şaft/direk/duvar ve eğimli köşe de çarpışır. Top bütünüyle kale çizgisini geçmeden gol olmaz. Kendi kaleye gol gerçektir; eşit skor beraberliktir.
- Gol/restart/finalde saat durur. Gol topu kale cebinde hareketine devam eder; çubuklar başlamış dönüşünü tamamlar. Duran/masadan çıkan top açık restart ve nötr tohumlu servisle döner; gizli gol, kaçış itkisi veya sonuç araması yok.
- Başlangıçtaki farklıJSlibm sonuçları yaklaşık39.saniyede farklı temasa/skora gidebiliyordu. Mikrometre konum ve10mikrometre/saniye hız ızgarası, trigonometrik yuvarlama ve temas toleransı bunu giderir.60Hz+ek temas anları keskin sekmeyi korur; kamera kendi sabit30Hz zaman örneklerinden simetrik yumuşatılır. Geri sarma/ön izleme/MP4aynı kayıt ve çizimi kullanır.
- Aynı22gerçek kafa/forma; sabit1080pçözünürlük, sabit full-body ayrıntısı ve ortak gerçek kafa sistemi. İsimler ekranCanvas'ında ölçülür; topun üstünü kapatmaz, taktikte sayısı azaltılır. Arena çatısı/ışıklar/bağlantılar/kale logoları ve gerçek kazanan taraftar tepkisi. Ortak üst gövde sevinçleri figürü çubuktan ayırmaz.

## Küçük PHP kurulumu
Canlı sitenin herkese açık build.php bilgisi çalışma sırasında **278/filesMatch:true** olarak doğrulandı. Bu paket onun üzerine hazırlanır.

1. `next90-update-v279.zip` dosyasını `public_html` içine yükleyip **aynı klasöre** çıkarın. İçinde yalnız `next90-update-v279.php` vardır.
2. Sohbetteki özel kurulum kodu dosyasını indirin. Sitenizin `/next90-update-v279.php` sayfasını açın, tek satırlık kodu yapıştırın.
3. **Güncellemeyi uygula** düğmesine basın. Başarı mesajı ve `build.php`279/filesMatchtrueolmalı. Başarı sayfası Dev Langırt'a bağlantı verir.
4. Kurucu başarıda kendini siler; ZIP'i sonra silebilirsiniz. Asıl dosyaların üzerine yazılır, `(1)`kopyası üretilmez. Bilinmeyen eski kopyalar silinmez. Eski değişen dosyalar public_html dışında0700korumalı yedekte tutulur. Modeller, yüz/forma görselleri ve özel veriler korunur.

Üretici artık sürümden bağımsızdır:
```
node tools/make-release.cjs
node tools/make-hostinger-update.cjs --base 278 --landing foosball.html --out docs/ai/research/foosball-v279
NEXT90_UPDATE_DIR=/workspace/football/docs/ai/research/foosball-v279 node tests/hostinger-update.cjs
node tests/update-generator.cjs
NEXT90_UPDATE_DIR=/workspace/football/docs/ai/research/foosball-v279 node tests/browser-hostinger-update.cjs
```
Sıradaki sürümde basekurulu sürümle değiştirilir;V278artefaktı değiştirilmez. Üretici şu an izinli kod/metin manifesti taşır. İkili varlık eklenirse yalnız yeni/değişen varlıklar için izin listesi/test genişletmesi ayrıca gerekir; tüm model paketi yeniden yüklenmez. Gizli kod yalnız yerel özel dosyada; kamuya açık PHPyalnızSHA256özetini içerir. Başka documentroot/symlink/eksik temel dosyada işlem reddedilir; hatada eski dosyalar geri yüklenir. Config/env/private/credential paketleme yolları üreticide reddedilir.

## Kanıtlar ve sınırlar
- Genel99/99test paketi PASS; son modeözel düzeltmelerin ardından foosballünite ve tarayıcı testleri ayrıca çalıştırılır.64diziliş eşleşmesi; gerçek ayak/gövde/şaft/köşe/kale, saat, konum kısıtları, takas, veri korunumu, determinizm, hava, doğal iki taraf galibiyeti/beraberlik ve gol kotası olmadan aksiyon yoğunluğu.
- Node/Chromium10senaryo: farklı dizilişler, açık/yağmur/kar, aynı tohum/gerçek skor ve bütün kayıtlı temas konum/hız/çubuk durumları birebir aynı. `parity.json`.
- Tarayıcı PASS: 22 gerçek kafa/forma, altı kamera/oran görünümü, yer değiştiren XI/79 numara, haftalık veri korunumu, boş/yeni seed ve EN menü, kar, çubuğa tam bağlı figürler ve geri sarılabilir taraftar sevinci. `browser.json`. Gerçek 1.3× MP4: H264 1080×1920/60 FPS + AAC, altı kare; dosya tekrar çözülüp görüntü ve sıfır olmayan ses doğrulandı (`video-probe.json`, `audio-check.json`).
- Kurucu PASS: anahtar/GET/base/documentroot/symlink, dört yeni dosya oluşturma, canonical overwrite, hata halinde geri alma, özel yedek, 565 manifest özeti, kendini silme; gerçek PHP HTTP + Chromium form/CSP kontrolü. `installer-tests.json`, `installer-browser.json`. Üretici altı özel yolu reddeder ve sonraki sürüm numarasıyla da çalışır (`generator-tests.json`).
- Fiziksel telefon/GPU veya tam uzunlukta bütün MP4matrisi sertifikası değildir. Bulut yazılımsal WebGLve sınırlı gerçek MP4çıktısı kontrolüdür. Ortak video/ses hattı korunur. MainpushHostingerkurulumu değildir; kullanıcı küçük kurucuyu çalıştırır.
- Ekran görüntüleri bu uygulamanın gerçek Canvasçıktılarıdır; konsept resim/fotoğraf değildir. Büyük denemevideoları veya modelkopyaları repoya eklenmez.

## Dosyalar

- [Küçük PHP güncelleme ZIP’i](next90-update-v279.zip): 189.462 bayt (~185 KiB). Tek kök PHP; ayrı model paketi gerekmez. Hashler `delivery.json`. Kurulum kodu kamuya açık repoya dahil değildir.
- Gerçek görüntüler: [yakın yayın](foosball-landscape-broadcast.webp), [dikey yayın](foosball-portrait-broadcast.webp), [taktik arena](foosball-portrait-wide.webp), [sonuç ve tribün](foosball-final.webp), [kar](foosball-snow.webp).
