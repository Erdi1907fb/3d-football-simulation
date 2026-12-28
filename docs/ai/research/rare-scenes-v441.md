# V441 — nadir goller ne sıklıkta?

Sayılar projenin zaten okuduğu bitmiş maç kayıtlarından ölçüldü (büyük ligler ve kupalar, 2026-27 sezonu).

| Olay | Kayıtta | Kullanılan oran (`RARE`) |
|---|---|---|
| Kendi kalesine gol | 873 golün 21'i (258 maç) | gollerin %2,4'ü |
| Boş kaleye gol | penaltı dışı gollerin yaklaşık %6'sı | gollerin %6'sı |
| Çizgiden çıkan top | 223 maçta 43 | maç başına 0,20 |
| Boş kaleyi kaçırma | 223 maçta 10 | maç başına 0,045 |

- Kendi kalesine gollerin dörtte biri kafayla (`ownHeader`).
- Sahne açılışa uymazsa pozisyon normal atak olarak oynanır; takım, dakika ve sonuç aynı kalır. Bu yüzden goller için istek oranı %14, çizgi için %8 fazladır.
- `tests/v441.cjs` 1500 tohumda oranları denetler.
