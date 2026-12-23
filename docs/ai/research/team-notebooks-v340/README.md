# V340 takım defterleri

İddaa’nın karışık ve yalnız ilgili turnuvaya ait son maç uç noktaları ortak analiz katmanında birleştirilir. Maç tarihinden sonraki sonuçlar, tekrar eden maçlar ve form etkisindeki hazırlık maçları dışarıda kalır. Örnek yeterliyse maçın turnuvası form sinyalinin en az yüzde 75’ini sağlar. Örnek yetersizse eldeki diğer rekabetçi maçların katkısı düşürülür. Bu ağırlık sadece geçmiş form sinyaline uygulanır. Kadro, puan tablosu ve maç önü fiyatları mevcut rollerini korur. Yeni model ailesi V339 sonuçlarını ve kalibrasyonunu yeniden yazmaz.

Salzburg–Sparta Prag, Rennes–Dinamo Zagreb ve Trabzonspor–Jablonec örneklerinde ilgili Avrupa kupası ve başka organizasyonların kayıtları İddaa’dan doğrulandı. Kaynağın bitmiş eski maçlar için geçmiş döndürmesi garanti değildir. Bir defter tam lig arşivi değildir. Elde bulunan maçları ve örnek sayısını gösterir. Takım raporları kapanmış tur ve haftalarda karşılaştırılan maçlardan oluşur. Yeni defterler yeni analizlerde gelir.

Paylaşım dili, sayfa ve video ayarlarından bağımsız olarak Türkçe veya İngilizce seçilir. Ayak Tenisi başlıklarında ⚽ 🥎 kullanılır. Hâlâ oynanmamış fikstürler böyle belirtilir. Ana sayfadaki normal ve büyük maç listeleri ile maç başlığının altında gün, tarih ve saat gösterilir. Türkçe Türkiye saatini, İngilizce tarayıcının yerel saat dilimini kullanır. Video katmanları değişmez.

V340 düzeltmesi Ayak Tenisi başlıklarında ⚽ 🥎 kullanır. Aynı sürümün önceki kurulumunda birikmiş raporlar da takım özetleriyle okunabilir.

## Avrupa takımlarında kapsam

66 kulübün yerel lig ve ilgili Avrupa kupası maç örnekleri doğrulandı. 59 takımda iki geçmiş doğrudan İddaa’dan geldi. İddaa kapanmış fikstürlerden geçmiş döndürmediğinde AEK Athens, Club Brugge, Feyenoord, Sabah, Slavia Prague, Sporting CP ve Viking için kaynak bağlantılı maç geçmişi kullanılır. Yerel sonuçlar ESPN, SK Slavia Praha ve TheSportsDB’den, Şampiyonlar Ligi sonuçları ESPN’den alınmıştır. Doğrulanmış girdiler İddaa’daki veri olduğunda devreye girmez. Yalnız maç önü kesiminden önceki yakın sonuçlar alınır. Bu başlangıç verisi oyuncu veya kart verisi oluşturmaz.

[66 kulübün CSV listesi](avrupa-takim-kapsami-v340.csv)

## 90 Dakika tek maç yayını

Tek maç ve çoklu maç seçimleri aynı bülteni ve tahmini kullanır. Tek maç yayını mevcut takım kitlerinden alınan renkleri kullanan momentum grafiği, güncel skor, takım altında dakika sıralı isimli gol ve kart olayları, momentum grafiğinde oyuncu değişiklikleri ve kümülatif istatistikleri gösterir. Skor elle düzenlendiğinde aynı veri bağlamı ile senaryo yeniden oluşturulur. Gösterilen olay ve maç istatistikleri simülasyona aittir. Mevcut 1080×1920 ve 1440×2560, 60 FPS video akışı, ses, hız ve TR/EN çıktıları iki modda da kullanılabilir. Başlık ve açıklama dili bağımsızdır.

Kart simülasyonu takım ortalamalarını, rakip baskısını, oyuncu mevkisini ve eşleşen ESPN sezon kadrosunda yayımlanan kart, faul ve maç sayılarını kullanır. İlk 11 yoksa mevcut sezon kadrosundaki aktif oyuncular kullanılır. İsim ve istatistik kapsamı sağlayıcıya göre değişir. Maçtan sonraki veri stüdyo tahminine girmez. 1× akışta dört düdük, devre arasında ve maç sonunda kısa bekleme ve olaylara göre uzatma ile toplam süre yaklaşık 50 saniyedir.

Her 90 Dakika videosunun 1. dakikasından 9:16 PNG kapak indirilebilir. Tekli ve çoklu düzenler 1080×1920 veya 1440×2560 seçimini kullanır. Çoklu kapağın tüm satırları içeri alınır, video yerleşimi korunur. Tek maç istatistik panelinde pas sayısı topla oynama oranının altında birikir. ESPN geçmişinden doğrulanan pas toplamları, aynı turnuva ve iç saha/deplasman eşleşmesiyle ağırlıklandırılır. Veri olmadığında pas sayısı simülasyondaki topa sahip olmadan hesaplanır.

Çoklu maç videosunda Orijinal veya Reels güvenli alanı yerleşimi seçilir. İki yerleşim de 9:16 kalır. Ön izleme ve MP4 aynı seçimi kullanır. Reels seçildiğinde tüm maç satırları platform arayüzü için bırakılan kenar boşluklarına göre yerleşir.

Tur raporu en büyük skor sapmalarını, sonuç tipi hatalarını, tamamlanmadan önce tahmini olmayan maçları ve son altı turda takımın gol tahmini sapmasını verir. Kalibrasyon mevcut kronolojik doğrulama kurallarını kullanır. Tek maçta geçmiş kutu skorları iki takımın hem kendi hem rakip istatistiklerini sağlar. Aynı turnuva ve aynı iç saha/deplasman koşulu ağırlık kazanır. Kullanılabilir olmayan değer için mevcut tahmin ve senaryo verileri kullanılır.
