# V300 hareket ve kar doğrulaması

V299 tabanı `f356a119`; Hostinger sürüm kontrolü V299 ve eşleşen kanonik dosyalar döndürdü. Kurucu, temiz V299 kopyası için hazırlanır.

Ubisoft arşivinden 94 yürüyüş, 48 koşu, 36 sprint ve 35 sıçrama örneği işlendi. Yürüyüş karşılaştırmasından sonra standart yürüyüş korundu. LaFAN1 koşu ve sprinti, mevcut hız ve hareket yönü doğrultusunda karışır. Poz katmanı top, temas zamanı, maç sonucu veya oyuncunun sahadaki konumunu hesaplamaz. Temas IK'sı koşu ve denge katmanının ardından çalışır. Aylık'ın adım mesafesi mevcut hız örneklerinden hesaplanır. [Ubisoft LaFAN1](https://github.com/ubisoft/ubisoft-laforge-animation-dataset)

Aynı 96 karelik yana hareket testinde ortalama üst gövde salınımı 0,0759 radyandan 0,0506 radyana indi. Üç yörüngede de (yana adım, koşu, sprint) duruş ayağının medyan yatay kayması sıfırdı. Koşu ve sprintte 96 karenin tamamında LaFAN1 devreye girdi.

Aynı 3,7 m/s başlangıç koşulunda ortak fizik motorunda top kuru zeminde 6,49 m, yağmurda 10,62 m, karda 3,35 m sonra durdu. Önceki sürümde top 10. saniyede üç zeminde de 26,51 m yol almıştı ve hareket sürüyordu.

Doğrulama komutları

```sh
python3 tools/mocap/extract-lafan1.py /ozel/lafan1.zip --balance --out /ozel/v300-profile.json
NEXT90_MOCAP_PROFILE=/ozel/v300-profile.json node tests/mocap-private.cjs
NEXT90_MOCAP_PROFILE=/ozel/v300-profile.json node tests/browser-mocap-profile.cjs
node tests/run-all.cjs
php build.php
```

Kurucu tek PHP dosyasıdır. GitHub'daki PHP, doğrulanabilir kod güncellemesi ve özel profilin şifreli paketini taşır. Kurulum kodu ayrı saklanır. Başarılı kurulumdan sonra profil dosyası `public_html` dışında, PHP oturumu yalnız yetkili tarayıcıda bulunur. Yeni oturum `/mocap-profile.php` sayfasından aynı kodla etkinleştirilir.

## Tarayıcı ve kurucu

11'e 11, 5'e 5, Japon Kale, penaltı, ayak tenisi, Dev Langırt, ayak basketbolu, futbol bowling'i, üst direk, karşı karşıya ve Aylık'ta gerçek profilin uygulandığı kareler gözlendi. Penaltı ve serbest vuruşta sekiz kar teması, kar/yağmur geçişi ve ileri–geri sarma doğrulandı. Tarayıcı testi yazılımsal Chromium WebGL kullandı.

Temiz V299 kopyasında güncelleme sonrası bütün 569 kanonik dosyanın özeti doğrulandı. Profilin anonim isteğe ve yalnız işaret çerezine kapalı olduğu, geçerli oturumun gerçek veriyi açtığı ve kurucunun başarıdan sonra kendini kaldırdığı test edildi.
