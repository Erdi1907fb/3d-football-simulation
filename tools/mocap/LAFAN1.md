# LaFAN1 yerel karşılaştırması

Bu sayfa V288 yerel karşılaştırmasını anlatır. V300'ün yetkili tarayıcı kurulumu ve testleri ayrı belgelenmiştir. [V300](../../docs/ai/research/motion-v300/README.md)

V288 ile aynı oyuncu iskeletinde ileri yürüyüş, koşu ve sprinti karşılaştırır. Düz ilerleyen, ileriye bakan poz bölümlerinden sol ayak temasıyla faz eşitlemesi yapar ve döngü medyanlarını mevcut ayak/kalça/gövde/kol eğrisi biçiminde üretir. Mevcut hız harmanlaması, temas IK'si, V288 kalkış/fren/dönüş tepkisi, yan ve geri adımlar ile hareketi yöneten maç motoru aynı kalır. Arşivde futbol topu teması veya şut fiziği için kullanılabilecek eşzamanlı top izi yoktur.

Python 3.11 ve NumPy gerekir. Ubisoft deposundan `lafan1.zip` dosyasını indirip çalışma kopyasının dışına koy. [Ubisoft LaFAN1](https://github.com/ubisoft/ubisoft-laforge-animation-dataset)

```sh
python3 -B tools/mocap/extract-lafan1.py /path/to/lafan1.zip --out /path/to/private/gaits.json
node tools/mocap/local-gait-preview.cjs /path/to/private/gaits.json
```

Terminal `127.0.0.1` üzerinde normal V288, yerel LaFAN1 ve karma profil adreslerini yazar. Önizleme statik sayfaları sunar. Canlı fikstür PHP servisi için mevcut yerel test düzeni kullanılır. Çıktı dosyasının hedefi Git çalışma ağacının dışında olmalı. Ham BVH, türetilmiş eğriler ve deneme videosunu Hostinger'e veya herkese açık bir depoya yükleme. [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/legalcode.en)

## İlk ölçüm

Resmî arşivden 11 yürüyüş, 4 koşu ve 2 sprint kaydıyla sırasıyla 94, 48 ve 36 geçerli döngü bulundu. Aynı iskelette ve aynı gidiş yolunda yazılımsal WebGL ile her hızda 32 kare karşılaştırıldı. Karelerin hepsinde farklı eklem pozu çıktı ve oyuncu kök koordinatları eşit kaldı.

| İzole hareket | V288 duruşta ayak kayması | LaFAN1 duruşta ayak kayması |
|---|---:|---:|
| Yürüyüş, 1,2 m/sn | 0,28 m/sn | 0,34 m/sn |
| Koşu, 3,0 m/sn | 0,70 m/sn | 0,60 m/sn |
| Sprint, 6,5 m/sn | 1,37 m/sn | 1,35 m/sn |

Tablo, ardışık iki karede de duruşta işaretlenen kramponun yatay hareketini ölçer. Ölçüm kısa bir stüdyo denemesinden gelir. Ölçüm süresince kamera mesafesi ve oyuncu iskeleti iki tarafta aynıdır. Yayın kalitesi, uzun maç veya farklı cihaz performansı bu ölçümün kapsamı dışındadır.
Karma profil ilk ölçümde mevcut yürüyüşü, LaFAN1 koşu ve sprintini kullanır.
