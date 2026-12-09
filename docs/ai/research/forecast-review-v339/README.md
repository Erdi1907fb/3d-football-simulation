# V339 · Haftalık tahmin değerlendirmesi

Mevcut Hostinger cron işi Süper Lig, Premier League, La Liga, Bundesliga, Serie A, Ligue 1, Şampiyonlar Ligi, Avrupa Ligi ve Konferans Ligi arasında döner. Tam lig fikstürü veya sağlayıcıda aşaması ve ayağı doğrulanan tam Avrupa eleme turu kapanınca rapor oluşur. Eksik, ertelenen veya çelişen sonuçlar sonraki turda tekrar kontrol edilir. İddaa’dan skora ek olarak bulunan devre skoru, korner ve kartlar kaydedilir. Doğrulanamayan oyuncu pazarları skorsuz kalır.

11’e 11 maç önü tahmini ve model sürümü korunur. 90 Dakika ile Kupon stüdyolarının otomatik tahminleri sunucuda zaman damgasıyla ayrı saklanır. Tarayıcı gözlemleri model eğitimine girmez. Sunucu, yeni 11’e 11 tahminlerini önceki kapanan haftalar üzerinde geriye dönük sınar. Eski ayarlara ve düzeltmesiz modele karşı ayrı haftalarda yeterli iyileşme yoksa kalibrasyon terfi etmez. Diğer ekranlar mevcut ortak tahminleri veya kalibre edilmiş gol beklentilerini kullanır.

Maç önü bağlamı, mevcut veri olduğunda lig sırası, hedef çizgilerine puan mesafesi, UEFA ilk 8/24, kalan maçlar, dinlenme, sonraki fikstür, eleme aşaması ve doğrulanmış ilk maç skorunu kaydeder. Mevcut form, kadro ve rakip karşılaştırmaları korunur. Maç sonrası bilgi yalnızca değerlendirmede kullanılır.

Kurulumdan sonra örnek rapor adresi `api.php?action=forecast-review&competition=ucl`. Eski tarayıcı çıktıları geriye dönük tahmin diye üretilmez. İstenirse `php cron.php --compact-reviewed-forecasts` en az 35 gün geçmiş ve değerlendirilen stüdyo arşivlerini doğrulayarak sıkıştırır.

9 Aralık TSİ canlı kontrolünde 8 Aralık’taki dokuz Şampiyonlar Ligi maçı için yayımlanmış 11’e 11 tahmini ve kesin skor bulundu. İlk ara kıyas 0 tam skor ve 4 doğru sonuç yönü. Bu ara kıyas, önceki Kupon veya 90 Dakika videolarının içeriğini doğrulamaz.

Kurucu canlıda görülen V338 için üretilmiştir. Hostinger’a yüklenince mevcut cron işi yeni akışı çalıştırır.
