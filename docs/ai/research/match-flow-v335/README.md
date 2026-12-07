# V335 maç akışı

V334 `e00e46c2` tabanına tek PHP. Dosyayı `public_html` köküne yükleyip kurulum kodunu gir. Kurulum uygulamadan önce mevcut dosyaları doğrular ve güvenli bir yedek oluşturur.

AEK Athens ve Galatasaray'ın kayıtlı kadrolarıyla 19 ve 81 tohumları denendi. İki hedef skor, değişiklik zamanlaması, oyuncu kimlikleri ve LED numaraları testte kontrol edilir. Ekran görüntülerindeki özgün oturumun senaryo kodu elde bulunmadığından deterministik fixture kullanılır.

Dev Langırt araması seçilen kadroya, formasyona, süreye ve havaya göre aynı fizik motorunu çalıştırır. En çok 24 senaryo dener. Eşleşme bulduğunda bulunan senaryo kodu alanı güncellenir. Aynı kod ve ayarlar sonucu tekrar üretir.

Tarayıcı denemesinde dört oyuncu değişikliği, 11v11 senaryolarının zaman çizelgesinde sınandı. Birindeki iki değişiklik ayrıca yatay ve dikey kadrajda üçer anda kontrol edildi (12 kadraj). Analiz hedefleri 0–1 ve 1–0 kaldı. Her iki denemede toplam 16 pozisyonun fizik motoru işlendi ve üç taç kaydı vardı.

Dev Langırt tarayıcı kontrolünde 30 saniyelik AEK Athens–Galatasaray senaryosu, `185` ile 0–0 verdi. 1–0 seçilince `NEXT90-6J2NJW` bulundu. Aynı kod doğal simülasyon modunda 1–0 üretti.

595 dosyalı temiz V334 kopyası, kullanıcıya verilen PHP ve kodla V335'e geçti. Dosya özetleri, canlı HTTP kurulum formu, yanlış kök reddi, yedekleme, geri alma ve başarı sonrası kurucunun kendini kaldırması ayrı testlerden geçti.

Tam regresyon paketi başarıyla tamamlandı. [Test özeti](../../../../tests/summary.json)
