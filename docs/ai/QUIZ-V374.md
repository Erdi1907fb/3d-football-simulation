# Football Quiz Studio · V374

## Kullanım

1. Ana menüden Football Quiz Studio’yu aç. Arama alanı oyuncu, takım, turnuva kazananı ve maç kayıtlarını gösterir. Oyuncu kartındaki düğme kişiyi üretim filtresine ekler.
2. Hazır şablon seç veya mekanizma ve filtreleri aç. Aynı grupta çoklu seçimi VE ya da VEYA ile uygula. Ayrı gruplar birlikte aranır. Özel liste için adları virgülle ayır. Seçilen türlerin ağırlık ve adet hedeflerini belirle. Yetersiz havuzda daha az soru gelebilir. Hazırlanmış sayıyı kontrol et.
3. Panelin dilini üstteki TR / EN ile, videonun dilini kendi seçim kutusuyla ayarla. Dili önce seç. Şablon değiştirmek yeni sorular üretir. Otomatik çeviri yerine soruların kaynak veriye bağlı metinleri tekrar kurulur. Kendi metnini ayrıca çevir.
4. Soru akışını aç. Kaynak, seçenekler, ipuçları ve cevapları gözden geçir. Yıldız favoriye ekler. Oklar sıralar. Özel soruda kaynak bağlantısı gereklidir. Otomatik soruda kayıtlı cevaptan farklı cevap dışa aktarımı durdurur. Metin değişikliğinin anlamını editör doğrulamalıdır.
5. Önizlemede kaydırıcıyı kullan. 720p, 1080p veya 1440p ile 30 ya da 60 FPS seç. Varsayılan 1080p60. MP4 hazırla ve görünen indirme bağlantısına dokun. En fazla 20 bölümlük seri sırayla işlenir. Tarayıcı çoklu indirmelere izin vermiyorsa bölümleri tek tek indir. Her bölümün sınırı 210 saniyedir. Üretilen MP4’ler sunucuda arşivlenmez.
6. Paylaşım metnindeki veri atıflarını koru. Görsel haklarını ayrıca doğrula. Geçmiş, favoriler ve şablonlar o tarayıcının yerel alanında tutulur. Geçmişi JSON olarak indirebilirsin. Geçmiş başarılı render sonrası kaydedilir. Cihazlar arası eşitleme yoktur.

## Kapsam ve ölçümler

- 12.500 farklı Wikidata oyuncu kimliği, 16.623 farklı kulüp kimliği, 201 milli takım kodu ve 253 bayrak dosyası var. Bayrak sayısı bağlı bölgeler ve Birleşik Krallık alt federasyonlarını da içerir. Oyuncuların milli takım adları tarihsel adlar ve yazım farkları içerir. Bu adları ayrı federasyonlar olarak saymadık.
- 4.387 teknik direktör kimliği, 8.710 göreve başlama kaydı, 3.198 bonservisli transfer, 532 ödül kaydı, 5.494 şampiyonluk kaydı, 117 gol krallığı kaydı. 9.363 oyuncunun seçilmiş bir lig sezonuna ait istatistiği var. Kariyerdeki bütün sezonlar veya bütün transferler eksiksiz değildir.
- 131 organizasyon koduna en az bir veri türü bağlı. 25 organizasyonda 33.034 tarihli kulüp maçı, ayrıca erkekler Dünya Kupası finallerinde 1930–2022 döneminden 964 maç var. Toplam 33.998 maç. Kapsam bütün dünya fikstürlerini içermez. Milli turnuvaların ve yerel kupaların bir kısmında yalnızca şampiyonlar bulunuyor.
- 2.902 yerel portre referansı ad ve doğum tarihi ile oyuncu kimliğine bağlandı. 9.598 oyuncu için bu yolla doğrulanmış portre yok. Yeni oyuncu fotoğrafı eklenmedi. 189 arma ve 122 iç saha forması referansı mevcut. Görseli olmayan soruda metin, çizim veya ilgili başka veri kullanılabilir. Yüz oyununa yalnız eşleşmiş portreler girer.
- 60 seçilebilir soru türü var. Ortak mekanizmaları farklı ilişkilerle kullanan türler dahildir. Örneğin ülke bayrağı ve yüz açma ortak mozaik sistemini kullanır. 178 Dünya Kupası istatistik şablonu ölçüt, aşama ve soru biçimi birleşimidir. Her biri ayrı bir animasyon değildir. 15 ölçüt ve dört kapsamda sayı, rekor ve iki takım kıyası test edildi. Eşit lider varsa tek lider sorusu kapalıdır. Penaltı serileri galibiyet ve gol sayımında yer almaz.
- Sekiz türde 73.037 benzersiz soru metni ve kimliği üretildi. Program seçenekleri ve görsel yolları denetler. Kaynaklardaki hataları bağımsız biçimde kanıtlayan ikinci bir veri tabanı yok. 1.188 örnek, hedeflenen konu kombinasyonları ve ardışık 20 × 10 soruda kimlik tekrarı kontrol edildi. Aynı bilgi farklı ilişkilerde yeniden çıkabilir.
- 12 görünüm mobil Chromium önizlemesinde denendi. Türkçe ve İngilizce 8,5 saniyelik gerçek MP4 örnekleri 1440×2560, 60 FPS, H.264, tam aralıklı 4:2:0 ve AAC 48 kHz çıktı verdi. 1080p60 ve mobil ekran emülasyonunda 720p30 indirme ve oynatma da denendi. Fiziksel iPhone, Safari ve 20 dosyalık seri indirme doğrulanmadı. Kodlayıcıya göre süre, renk aralığı ve boyut değişebilir.
- Stüdyo ve veri paketi toplam 5.129.393 bayt. Video, ham Parquet, kaynak ZIP ve özel kurulum anahtarı Git’e eklenmedi.

## Kaynaklar ve lisanslar

[OpenFootballBase-Data](https://github.com/florentfougeres/OpenFootballBase-Data/releases/tag/data-1.46.3), Wikipedia katkıcıları, Wikidata ve OpenFootball. [Fjelstul World Cup Database](https://github.com/jfjelstul/worldcup), © 2023 Joshua C. Fjelstul, Ph.D. Seçim, birleştirme, alan azaltma, dil uyarlaması, hesaplama ve sıkıştırma uygulandı. Uyarlanmış veriler [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) koşullarına tabidir. [flag-icons](https://github.com/lipis/flag-icons) MIT izni quiz-license.html içinde. Eski fotoğraf ve armalar için toplu ticari yayın izni doğrulanmadı. Ayrıntılar ASSET-LICENSES.md içinde.

İncelemede OpenFootballBase, openfootball/worldcup, worldcup.json, champions-league, leagues ve world, withqwerty/open-football, salimt/football-datasets, dcaribou/transfermarkt-datasets, QASports betikleri ve StatsBomb açık veri belgeleri de tarandı. Ayrı kaynaklardaki olası tekrarlar ve yeniden kullanım koşulları nedeniyle bunlardan yeni ham veri kopyalanmadı. QASports2, Commons medya hakları ve her alternatifin bütün sürümleri tek tek denetlenmedi.

## Teknik notlar

Yeni sayfalar quiz.html ve quiz-license.html. İstemci assets/quiz-engine.js, quiz-video.js, quiz-ui.js ve quiz.css. Veri bölümleri assets/quiz içinde. Bayraklar gerektiğinde yüklenir. Diğer dört bölüm stüdyo açılışında çözülür. Ana sayfa, video çekirdeği, ana menü ve .htaccess ile birlikte mevcut kurulum kullanılır. Basketbol değişiklikleri basketbol.html ve assets/basketball-video.js içindedir. assets/penalty-link.js, index.html, index.php, build.php, tahmin.html, VERSION ve sürüm manifesti güncellendi. Futbol tahmin motoru, özel arşiv ve cron değiştirilmedi.

Yenileme için Python 3.12 ve DuckDB ile depo kökünden `python tools/quiz-data.py /tmp/quiz-cache --download` çalıştır. Önbellekteki sürüm aynıysa ana arşivi yeniden indirmez. Yeni sürümde arşiv yenilenir, manifestteki tablolar seçilir. Şema 49 değişirse dönüştürücüyü incele. Dünya Kupası ve bayrakları yenilemek için yeni bir önbellek dizini kullan. Tarih sınırları, kaynak sürümü, telif bilgileri ve şablonların geçerliliğini gözden geçir. `node tests/quiz.cjs`, `node tests/quiz-capacity.cjs` ve yerel PHP sunucusuyla `QUIZ_ORIGIN=http://127.0.0.1:18247 node tests/browser-quiz.cjs` çalıştır. Sürüm etiketlerini, manifesti ve güncelleme paketini yeniden üret. Sunucuda kendiliğinden veri indiren görev yoktur.

## Kalan işler

Listede yer alan 60 isteğin bazılarına karşılık alternatif bilgi türleri var. 3B tarihî gol, bir sonraki gol simülasyonu, 3B taktik karar, galibiyet simülasyonu, gol sevinci tanıma, tarihî arma evrimi ve sesli soru okuma yoktur. Transfer ve kadro verileri her dönem için eksiksiz değildir. Oyuncu aktiflik ve emeklilik durumu için kesin çıkarım yapılmadı. Son kayıtlı kadro, ödül, yaş ve bilinirlik filtreleri kullanılır. Bilinirlik editoryal bir puandır. Şablonlar bilgi videosu üretir. İzleyicinin puanı sosyal medya platformundan otomatik okunmaz. Kişisel düzenlemeler, bazı özel adlar ve bazı veri kaynağı etiketleri otomatik çevrilmez.

## V374 doğrulaması

132 test geçti. İlk çalıştırmada beş PHP testi gerekli eklentiler kapalıyken hata verdi. Beşi de ctype, iconv ve mbstring yüklü PHP ile geçti. Güncelleme V370, V371, V372 ve V373 dosyaları üzerine ayrı ayrı uygulandı. 630 dosyanın özeti eşleşti. Kurucu 7.066.227 bayt. Beş soruluk karma örnek 38,5 saniye sürüyor. Tarayıcının açılması, seçim, render ve indirme dahil bu test ortamında yaklaşık 38 saniyede tamamlandı. Hız cihaza bağlıdır.
