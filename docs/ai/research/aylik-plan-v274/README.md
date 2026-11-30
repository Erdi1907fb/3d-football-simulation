# Aylık / 9 Aylık — Headers and Volleys: araştırma ve uygulama planı

2026-11-30. **Yalnız plan; kullanıcı bu aşamada yeni modu kodlamamamızı istedi.** T-417. Kullanıcı önce V274 araba futbolunu istiyor. Bu belge sonraki oturumun karar ve uygulama başlangıcıdır; yeni modun bittiği anlamına gelmez.

## 1. Araştırmada ne doğrulandı?

Globalde yaygın ad **Headers and Volleys** (Heads & Volleys de kullanılıyor). Türkiye'deki Aylık/9 Aylık aynı tek kale, dönüşümlü kaleci oyun ailesinin yerel çeşitlerinden. Tek, bütün bölgelerde geçerli resmî bir puan kitabı yok. Oyuna tek bir değişmez "resmî" sayı tablosu gömmek doğru olmaz.

- [The FA — Your game, your rules](https://www.thefa.com/news/2014/Jun/01/dust-of-your-boots-and-get-involved-with-reds-v-blues): havadan kafa/vole ile bitiriş; can sayımı dahil çok sayıda yerel çeşidin varlığını açıkça belirtir. Bu kaynak, tek kural seti olmadığının temelidir.
- [FIFA Training Centre — Street football, Volley’s and headers](https://www.fifatrainingcentre.com/en/practice/grassroots/8-to-12/street-football.php): en fazla10kişi, kişi başına3puanla başlayan eğitim örneğinde isabetsiz vuruş kaleci değiştirir, kaleci gol yiyince puan kaybeder; sıfır puanda elenir. Kaleci elenince en yüksek puanlı oyuncu geçer; son iki oyuncu birlikte kazanır. Bunlar FIFA'nın **o antrenman örneğinin** kurallarıdır; Türk Aylık çeşidinde son tek şampiyona uyarlama ayrıca gerekir.
- [World Class Coaching — Playground Games, Sean Reed](https://wcctrainingcenter.com/playground-games/): havada vuruş, kalecinin yakalaması, isabetsiz/uygunsuz bitiriş sonrası kaleye geçiş açıkça tarif edilir. Bu örnekte başlangıç canları kaleci11/diğerleri10dur. Kullanıcının havada yakalama örneğini destekler.
- [Planet Football — Heads & Volleys](https://www.planetfootball.com/lists-and-rankings/heads-volleys-wembley-doubles-guide-uk-childhood-football-games): yere değmeden yakalanan şut ve auta vuruşta kaleci değişimi; bazı yerlerde direğin oyuncuyu kurtardığı ek kural. Direk istisnası varsayılan olmak zorunda değildir.
- [Dünya Etnospor Ansiklopedisi — Dokuz Aylık/21 Aylık](https://encyclopedia.worldethnosport.org/spor-detay/dokuz-aylik-oyunu-21-aylik): indekslenmiş metinde9/13/21eşikleri, bazı vuruşlarda farklı ağırlıklar ve sektirme sayısına göre değer anlatılır. Örnek ağırlıklarda omuz3, vole5, röveşata9 vardır. **Tam sayfa yönlendirme döngüsü verdi; bu ayrıntılar arama motorundaki metinden doğrulandı.** Tek evrensel tablo olarak sunulmuyor.
- [Normal Sözlük — Aylık Oyunu](https://normalsozluk.com/b/aylik-oyunu--412164): yerel oyuncu hatıralarında sektirme sayısı, kafa3 ve penaltılı final anlatılır. Topluluk anlatımıdır; normatif kaynak değildir.
- [Derin Games — 9 Aylık](https://deringames.com/9aylik/): ücretsiz oynanabilir3Dörnek. Yayımlanan sayfa notlarında farklı dengelenmiş vuruş değerleri var. Hazır, doğrulanmış açık kaynaklı ve bizim mimarimize uygun bir depo bağlantısını bulamadım; ücretsiz oynanabilmesi kaynak kodunun kullanılabilir olduğunu göstermiyor.

GitHub'da "headers volleys football game goalkeeper source code" ve "9aylik dokuz aylik football game" aramaları yapıldı. [marc-ajram/football-game](https://github.com/marc-ajram/football-game) gibi şut/kaleci örnekleri çıktı; bizim dönüşümlü çok oyunculu Aylık kurallarının hazır karşılığı doğrulanmadı. Bu aramalarda bulunmaması, hiçbir deponun olmadığı iddiası değildir. Önerim mevcut futbol altyapımızla küçük bir kural modülü kurmak; yeni ağır motor veya ücretli paket gerekmez.

## 2. Kullanıcının tarifine uygun önerilen temel oyun

İlk prototip4–6kişi; sonrasında3–10seçilebilir oyuncu. Tek kale, bir geçici kaleci, diğerleri ortak alanda pas/kaldırma/havadan bitiriş. Her oyuncunun kendi kalıcı "ay" sayacı var:0ile başlar, seçilen eşiğe (varsayılan9) ulaşınca elenir. **Kaleci değişince kişinin ayları korunur; eski kalecinin sayacı yeni kaleciye devredilmez.** Son kalan tek oyuncu şampiyon.

Bunlar bizim ürün için önerilen varsayılanlardır; yukarıdaki kaynakların tek bir ortak resmî kuralı olarak sunulmamalı.

| Olay | Önerilen karar |
|---|---|
| Geçerli kafa/vole/röveşata golü | Vuruş değerini mevcut kalecinin ayına ekle. Aynı kaleci, elenmediyse, oyunu elle başlatsın. |
| Yere değmeden ilk temiz yakalama | Gerçek son şutu atan oyuncu kaleye geçsin; eski kaleci sahaya çıksın. Otomatik fazladan ay cezası varsayılan kapalı. |
| Top dışarı çıktı | Gerçek son temas eden saha oyuncusu kaleye geçsin. Başka oyuncuya çarpıp çıkarsa ilk vuranı suçlama. |
| Kaleci oyuncuya çarptırıp dışarı attı | Gerçek çarpışma oluştuysa son dokunan saha oyuncusu kaleye geçsin; temas yoksa onu cezalandırma. |
| Kaleciden doğrudan dışarı / dokunulmamış başarısız dağıtım | Aynı kaleci yeniden başlatsın; kötü dağıtım +1ay seçeneği ayrıca ayarlanabilir olsun. |
| Kaleci topu sektikten sonra tuttu | Havada temiz yakalama sayılmasın; kaleci aynı kalsın, elle yeniden başlatsın. |
| Kalecinin çelmesi | Temiz yakalama ile karıştırılmasın. Top içerideyse ralli sürsün; dışarıysa son temas kuralı işlensin. |
| Yerden veya geçersiz bitiriş | Gol/ay yazma; geçersiz vuruş yapan oyuncu kaleye geçsin. |
| Direkten dışarı | Varsayılan son temas/aut kararı. İstenirse "direk kurtarır" kuralı açılabilsin. |
| Sayaç eşiğine ulaşma | Oyuncu elensin, çarpışmalardan çıkarılıp kenara alınsın. Yeni kaleci, kalanlar arasından seçili kurala göre belirlensin. |

Kaleci seçimi için önerilen devam kuralı: elenme sonrası en az ayı olan aktif oyuncu; eşitlikte kaleye daha az/uzun süre önce geçmiş olan. "Sıradaki" ve "tohumlu kura" alternatifleri menüde olabilir. Bu bir tasarım önerisidir.

## 3. Sayı ve sektirme ayarları

İki açık isimli ön ayar öneriyorum:

- **Klasik Aylık:**9/13/21ay eşiği, ayrı ayarlanabilir kafa/vole/röveşata/omuz değerleri. Yerel kaynaklarda kafa3, vole5, röveşata9gibi tablolar var; bunlar tüm bölgeler için tek standart değildir. Omuz/bacak arası ve kombinasyonların ayrıca açılması ikinci aşamada.
- **Dengeli video:** daha uzun mücadele için hava vuruşu1, kafa2, röveşata3gibi düşük ağırlıklar. Bu bizim önerdiğimiz video dengesi olur, tarihsel kural diye etiketlenmez.

Sektirmede "her başarılı havada kontrol +1", sadece vuruşun kendi değeri veya ikisini birleştiren seçenek bulunabilir. Top yere değince hava zinciri sıfırlanır. Aynı temasta arka arkaya çalışan fizik adımları birden fazla sektirme yazmamalı. Üst bonus sınırı seçilebilir olsun; sınırsız puan seri vuruşla tek pozisyonda eleme yapabilir, bunun seçilmiş kural olduğu görünmeli.

Kendisi kaldırıp vurma ve sadece arkadaş pasından gol seçenekleri ayrılmalı. Kullanıcının sektirme isteği için ilkini açık öneriyorum. Son iki kişi kalınca kendi havaya kaldırıp bitirebildiği karşılıklı kaleci değişimli final doğal biçimde çalışır. "Sadece arkadaş pası" seçilirse final davranışı önceden belirtilmeli: kendi kaldırmasına izin veren final veya mevcut penaltı altyapısıyla final; son anda gizlice kural değişmesin.

## 4. Saha, kaleci ve hareketler

Küçük, açık sınırlı çim alan; kaleci ceza alanı içinde, saha oyuncuları belirlenen hücum alanında kalır. Kalecinin dağıtımı gerçek elden çıkış noktası/hızından başlar. Oyuncuya çarptırma kararı bedensel temasla oluşur; hedeflenen oyuncuya senaryo gereği otomatik temas verilmez. Top dışarı çıkabilir, görünmez arena duvarıyla geri sektirilmez.

Kalecinin vücut/baş/kollarına, oyuncuların kafa/ayaklarına gerçek temas gerekir. Kafa, vole, röveşata ve havadan hazırlama hareketleri ortak futbol animasyonu/temas altyapısından gelir. Pasör–bitirici–seken topu toplayan roller konumdan ve uygunluktan çıkarılmalı. Herkesin aynı topa yığılmasını veya aynı oyuncunun tüm pas/şutları almasını önlemek için destek mesafeleri ve kısa rol bağlılığı gerekir.

Kaleci değişiminde tek oyuncunun kimliği/yüzü/forması korunur; iki kopyası oluşturulmaz. Eski kaleci yerini bırakır, yeni kaleci yürüyerek girer; top elle devredilir veya alınır. Bu geçiş kısa ve anlaşılır olmalı, top/oyuncu ışınlanmamalı. Rol değişimi ve eleme arasında maç saati akmamalı. İsimler, kimin kalede olduğu ve örneğin "Havada tuttu → Osimhen kaleye" açıklaması net gösterilmeli.

## 5. Teknik akış ve ilk testler

Kurallar küçük UMDmodülünde; ortak Scene, yüz, forma, karakter, sevinç, top ve kaleci fiziği yeniden kullanılır. Yeni bir bağımsız futbol fizik çözücüsü yazmak yerine gereken kural/temas arayüzleri ortak modüllere eklenir. Senaryo kodu/yeniden hazırlama ve MP4aynı kaydı kullanır. Bu modun eğlence sonucu korunan11v11gerçek maç tahminine yazılmaz.

```mermaid
flowchart LR
  A[Kaleci elle başlatır] --> B[Pas / sektirme / hava vuruşu]
  B --> C{Gerçek olay}
  C -->|Geçerli gol| D[Kaleciye ay ekle]
  C -->|Temiz hava yakalama| E[Vuran kaleye]
  C -->|Dışarı| F[Son dokunan kaleye]
  C -->|Top içeride| B
  D --> G{Eşik doldu mu?}
  G -->|Hayır| A
  G -->|Evet| H[Eleme / yeni kaleci]
  E --> A
  F --> A
  H --> I{Tek kişi kaldı mı?}
  I -->|Hayır| A
  I -->|Evet| J[Şampiyon ve kısa sevinç]
```

Her ralli için son temas eden, son geçerli şutu atan, son yer teması, hava zinciri ve kararın işlendiği olay kimliği ayrı kaydedilir. Aynı fizik adımında gol ve aut iki ayrı karar olmamalı: önce gerçek kale geçişi değerlendirilir. Kafa/vole niteliği bir metin etiketiyle sonradan uydurulmamalı; temas ve topun yerden ayrılma kaydından çıkarılmalı.

İlk kabul testleri: temiz hava yakalama/sekmiş topu tutma ayrımı; kaleciden çelme; üçüncü oyuncuya çarpıp aut; çizgiye değip içeride kalan top; geçersiz yerden gol; tek temasa tek sektirme;9aşımında tek eleme; rol değişiminde aynı kimlik ve doğru forma; savunma alanı sınırı; son iki kişi finali; sabit seed/geri sarma/MP4eşitliği; zaman sınırında kalan çoklu oyuncular için dürüst tamamlanmamış sonuç.

## 6. İlerleme sırası

1. **Kural prototipi:** dört oyuncu, tek kale, standart tek puan, temiz tutuş/aut/rol değişimi/eleme. Önce doğru kararlar ve olay kayıtları.
2. **Futbol hareketleri:** havadan hazırlama, kafa/vole/röveşata, sektirme, gerçek GKdağıtımı ve oyuncuya çarptırma. Hareketin görseli ile fiziksel temas birlikte doğrulanır.
3. **Kural menüsü ve yayın:** klasik/dengeli ön ayarlar, ay/sayı/bonus ayarları, net açıklama bandı, yakın aksiyon kamerası, oyuncu/forma seçimi, final.
4. **Video ve kapsam:** hız, ses, farklı oyuncu sayıları; daha sonra istenirse haftanın maçı/turnuva entegrasyonu. Tam uzun MP4ve fiziksel mobil performans ayrı doğrulama işi.

**Önerilen başlangıç:** önce1.aşama, oyuncuların mevcut gerçek yüzleri ve formalarıyla. Ancak bu oturumda uygulamaya başlanmadı; kullanıcı planı inceleyip sonraki adımı istediğinde devam edilecek.
