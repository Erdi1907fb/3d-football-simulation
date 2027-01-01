## V458 · Codex · 2027-01-01

Keep source touches and solved contacts as boundaries. Interpolate only between them. Read closing speed along the opponent vector and favour the far foot. Presentation offsets belong on the joints, never on the recorded score or the event clock. Check V435, V439, V450 and V458 for future changes. Physical constants are gameplay tuning, not measured player tracking data.

Reference material for the design
- England Football Learning, https://learn.englandfootball.com/articles-and-resources/coaching/resources/2022/Top-tips-for-dribbling-in-football
- https://learn.englandfootball.com/sessions/resources/2026/Marking-and-intercepting-sessions-dynamic-defending
- https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/forces-on-a-soccer-ball/
- User-selected demonstration DhnTlmVinUm. No footage, code or sound imported.

## V457 · Claude

- Missing kits are drawn from colours and patterns; no further kit files are downloaded (the source site's terms forbid bulk use). Drawn shirts carry the crest and no sponsor.
- A special crest on a kit (Chelsea's third shirt) stays as the club made it; the score panel always shows the official crest.
- Club names are joined by explicit aliases, never by dropping words: Barcelona SC is not FC Barcelona.

## V453 · Claude

- Human pace is settled after every decision: who shoots, when, where the ball goes and how it ends never change; only the way between two places does.
- A held save in a forecast goes on for about 1.5 s of film (the throw). A summary never shows a pass that is not in the data, so there the keeper only walks out with the ball.
- A typical face is always the mean of at least nine portraits and never named as a likeness (`faceLikeness: 'stylised-estimate'`). The choice is made once per player id. A real picture or scanned head always comes first.
- Moods, cloth and gait are drawing only.

## V452 · Claude

- Body builds change the look only. Order: reviewed or EA table, then height and weight, then the role.
- The body morphs are always rebuilt after the shirt has been cut; a new cut must keep `tests/v452.cjs` green (no turned-over cloth, no cracks).
- `end-sequence.js` keeps the ways of the latest ending; it stays a function of the age and gives the same picture for any order of frames.
- Turning speed is limited in the drawing (13 rad/s), never in the engine.

## V451 · Claude

- Counter and corner are never written as a goal type: the pressure map shows the counter, the corner kick is seen, a headed goal is "KAFA GOLÜ".
- Goal heap, goal balls and crowded box belong to 11v11 (forecast and summary) only; the single and multi match boards stay as they are.
- Reactions and the scrum are drawn after every decision has been taken; they never change who shoots, when, or how it ends.
- The other modes share the 11v11 act book; their rules, results and durations stay their own.

## V450 · Claude

- Duels are drawn around the known result: a defender may arrive late, slip or be beaten, but he never changes who shoots, when, or how it ends.
- In a finished match the kind of attack comes from the supplied data only; without data the plain drawing stays.
- Day and evening light was offered and not wanted. Titles and scenes on multi-match boards from the same list were not wanted either.

## V449 · Claude

- Smoothing is drawing only: it starts when a joint moves faster than a person can, never on a normal movement, and never on the striking foot, on hands that hold the ball or on a diving goalkeeper.
- Team movement may change around a chance; who shoots, from where, when and with what result may not.
- The goal seen from the front and the turned pressure map were tried and rejected by the user. The flat pressure map stays.

## V448 · Claude

- A new league always joins the shared league path; no league gets its own forecast rules.
- In a league whose players are little known, a short name is only matched inside its own club: a namesake elsewhere is worse than a name without a photo.
- New goal scenes use the time the celebration already has. They never change the length of a film, a score or a scorer.
- The giant screen shows the league emblem between the figures, never a dash when there is an emblem.

## V447 · Claude

- A new cover is always added beside the classic one, never in its place, with its own button name and file name.
- Covers never show a score, and all their content lies inside the 3:4 crop of profile grids.

## V446 · Claude

- The summary source counts the goal mouth from the attack's other post: store `100 - y`. Check any new coordinate against a second known point (blocked shots) before drawing it.
- Real data stays real (minute, shooter, place, result). What the data does not say (where exactly a miss passes, how far a save bounces, who presses) must be what a football viewer would expect.
- A face is only taken from another form of a name when club or birth date confirms it; two possible men mean no match.
- Face landmarks place a photo on a head in the page; they are never stored and never identify anybody.

## V445 · Claude

- The most likely score of every single match is not a likely round: scores are chosen against the round's own expected spread. The user accepts about two exact scores in a hundred less for it; the right side must not suffer.
- Never draw a score by lot, and never move a published score because of its neighbours alone.
- A league calendar may carry one placeholder day per round; pairing plus round number identifies the match.

## V444 · Claude

- iddaa's league list describes the open matches of the moment, not all leagues: an unknown league asks for a new list, a known name is never forgotten.
- Text folded by PHP may carry a combining dot after "i" (İ); compare league names without it.

## V443 · Claude

- The glove print stands for a save by the goalkeeper only; a post, a block, a miss or a clearance off the line never shows it.
- The armband replaces the goal band, it does not come on top of it: one effect per moment.

## V442 · Claude

- `poseActor` starts every picture from a neutral body: position and rotation of every joint a motion layer adds to must be reset first.
- Running or watching the ball is a lasting decision, not a speed threshold; away from the ball paths and shoulders are evened out, at a touch nothing is.
- Only the summary film carries the title "MAÇ ÖZETİ"; forecast films keep their own opening.

## V441 · Claude

- The story of an attack (score, minute, scorer, shots, passes, ball) is decided first; the team shape only moves men without a part and may never change an event, the film's length or put a receiver offside.
- Rare endings appear only in forecasts saved with `expanded-v3`; published replays stay `expanded-v2` for ever. Frequencies come from real records, not taste.
- In summaries only the unknown movement is adapted: a receiver who would have been offside starts level with the last man, because the real goal stood.
- A league's result table carries that league's colours; white only behind the crests.

## V440 · Claude

- The home protest in 11v11 uses the owner's stadium recording (`varBoo`), only when the visitors score at a real home ground, and ends with the celebration. Other modes keep the CC0 recording.
- A panel or surface never switches in one frame at a whistle; it eases, without changing the film's length.

## V439 · Claude

- A match summary shows known facts only as facts: goals, chances, minutes, passes and cards come from the record, the rest of the play is filled in and the shared text says it is an animation. No shot record means no summary.
- Substitutions and yellow cards are short lines, never scenes; a red card is a scene. The film ends on the score after extra time even though the list keeps the 90-minute score.

## V438 · Claude

- A new national league is a `league: true` entry in `assets/domestic-cups.json` plus one feed id and one detail id; no league-specific code. Two known club names are compared by identity, never by similarity.
- Board effects never move a row onto another and never change film length, whistles, names or scores. Rejected after samples: city skylines, photo ending, LED opening, travelling ball.

## V437 · Claude

- Finished-match post names carry no date, no score and no more than one league; the description holds the date and the fixtures.

## V436 · Claude

- Prediction films and captions say what they are, an animated simulation, without "18+" or tipster wording. Coupon films keep their 18+ and "not betting advice" lines: they are betting content.

## V435 · Claude

- Concepts are opt-in per video, never automatic and never remembered. They decorate empty space only: names, scores, crests, charts and league colours stay as they are.

## V434 · Claude

- Celebration length: the user compared V431 and V433 by ear and chose the old, shorter one for home and away goals. Do not lengthen it again unasked. The V432 notes about 8.5 s are superseded.

## V433 · Claude

- Locks on a board are silent; only the last match gets the final whistle (user decision, several whistles in a row were noise).
- The MS stamp never covers a score, not even while landing: both halves of the row move apart and it grows in the gap.
- The whistles reuse the user's own VAR boo recording, quiet and filtered; no new sound file.
- The best chance of the map is named without its xG value (user decision from V426).
- Shots and shots on target on the map end on the official totals, so the map and the statistics never disagree.
- Matches without shot data and penalty shoot-outs keep the old break screens; nothing is made up.

## V432 · Claude

- The away cheer reuses the tail of the existing near-miss recording, so no new sound file or licence was needed.
- The build-up sound is identical for both sides; only the ball crossing the line reveals who scored.
- Celebrations use the recording's real length; following sounds overlap its fade instead of cutting it.
- No kick-off scene after goals: tried in a draft and dropped by the user, because it cut the celebration short. Boards with several matches get no silence either.

## V430 · Claude

T-610. The run-up, goalkeeper and referee are illustration; in finished matches the taker, minute, outcome and end point come from the source, and an unknown end point is not drawn.

## V429 · Claude

T-609. The user accepts a small loss of exact hits (about 1 in 200 matches) for a round that does not repeat itself. Alternatives must stay within .05 of the best score; no dice.

## V428 · Claude

T-608. The user lifted the two-chance ceiling but does not want filler: only clear chances from supplied shots or the replay may exceed the usual number.

## V427 · Claude

T-607. The published score is chosen, never drawn. The official lock no longer blocks the first iddaa price; an exported video, a settled match or an iddaa-priced forecast still never changes. Outside data (ESPN price, club power) is allowed in forecasts at the user's request; coupons keep iddaa prices.

## V425 · Claude

T-605. BSD totals fill a finished match only when FotMob has none; the archive used for forecasts is untouched. Shots on target below the goals scored are dropped as impossible. The panel shows the five metrics that exist. BSD publishes no shots, xG, momentum, goal build-up or per-half values for this cup. iddaa past-match-detail holds goals, yellow cards and corner totals only, so it is not used.

## 2026-12-23 · VAR iptalinde kullanıcının seçtiği yuh kaydı (V426)
- Kaynak: YouTube `8nzwVaxdX00` ("Pfeifkonzert Fussballstadion…"), dosyayı kullanıcı verdi. Lisansı doğrulanmadı; telif riski kullanıcıya söylendi. Diğer modların `PULSE_AUDIO.boo` sesi (CC0) değişmedi.

## V424 · Claude

T-604. Shots, on target, xG, corners, offsides and cards are counted from supplied minutes; possession uses the supplied first-half share, then the time-weighted running share; passes and fouls appear at half-time. A list more than two off the official total is not used and the cell shows a dash until full time. The last frame is always the official total. Goalless matches now receive details too.

## V423 · Claude

T-603. A match more than 4.5 days from the median kickoff of its matchweek is 'moved'. Moved finals join the visible round when played after its start (match.round), never decide which round is current, and are left out of the round evidence.

## V422 · Claude

T-602. Names differ between iddaa and FotMob, numbers do not. logos.php?team=<id> serves only clubs present in the results archive and stores the PNG in crest-library. Order: bundled, catalog, iddaa library, FotMob number.

## V421 · Claude

T-601. crowd-goal.mp3 has its roar at 4.1 s (ROAR in predict-audio.js); goalWindows() aligns it and shortens the lead when goals follow quickly. Attack length was fitted to the recording, not the recording stretched. Multi and mixed layouts keep plain goal cheers. The bed is no longer low-passed at 1900 Hz; tone is shaped with EQ and the loop seam is cross-faded.

## V420 · Claude

T-600. gr.1 and sa.1 are leagues on the DC calendar path (DC_LEAGUES): stage week-N, no ties, learning phase 'league', postponed fixtures counted as void so a week can close. gr.1 left FR_COMPETITIONS because it has no season dataset (its review could never close). BSD goal detail lives in goal-details-<comp>.json and is merged only at display time (gd_apply); any goal count, side, minute or kind mismatch leaves the archive untouched. If the FotMob detail page is not available after a verified FT, a provisional story is built from BSD and replaced later; provisional rows never enter closed rounds or calibration. Forecast goal kinds use their own hash, existing random streams are unchanged. Volley and overhead kick are not supplied: plain goal.

## V419 · Codex

T-599. Use the shared ordered kick records and a deterministic clock for drawing and audio. Keep regulation scores separate and avoid revealing winners early.

## V418 · Codex

T-598. Use the cup review calendar for immediate archive collection. Keep verified FT scores while waiting for detail, preserving a matching seeded graph. Never treat shootout totals as regulation scores.

## V417 · Codex

T-597. Verify unknown cup stages by matching both teams and kickoff in the FotMob competition calendar. The Saudi Super Cup uses direct penalties per the published competition format (https://en.wikipedia.org/wiki/Saudi_Super_Cup#Competition_rules). No 2026-specific federation PDF was verified.

## V416 · Codex

T-596. Use the verified match detail when a late live cup listing lags. An FT fixture with no matching event feed gets a score card only. Keep cup learning separate from league evidence.

## V415 · Codex

T-595. Preserve stored snapshots, revision, team names and mixed-case names. Handle Turkish and international I separately.

## V414 · Codex

T-594. Never label a league match sheet as a confirmed cup XI. Enforce pre-match cutoff and 28-day freshness. Simulation positions are estimated. TFF match IDs come from dated league results.

## V413 · Codex

T-593. A complete 1X2 with a floor price is used as normalized evidence at reduced weight, never as a coupon price. Preserve exports and previous scores in the requested pre-kickoff round repair. Group ranks reconstructed from fixtures are estimates.

## V412 · Codex

T-592. Keep forecast mass separate from representative seeded score. Preserve locks. No Cup feed switch. Partial retrospective on 688 fixtures improved mean log loss 0.9998 to 0.9887 but TR regressed 0.8723 to 0.8758. Monitor draw and wide margin frequency.

## V411 · Codex

T-591. Biten maçların paylaşım metni seçili takımları ve turnuvaları içerir. Kaynak ve marka satırı eklenmez.

## V410 · Codex

T-590. Doğrulanmış maçları takım formunda kullan. Tam tur kapanınca ara kayıt aynı tura eklenmez. Tur eğitimi, maç öncesi tahminler ve 90 dakika skor doğrulaması korunur.

## V409 · Codex

T-589. Dolgu ve kontur parlaklığını istatistiklere özel sınırla. Saha ve momentum eğrisinin renklerini koru.

## V408 · Codex

T-588. Manuel forma için otomatik renk sırasını rakibin başlangıç renklerine göre çöz. Rakibin sonradan yaptığı seçimleri kullanma.

## V407 · Codex

T-587. Grafik dolgusu ve saha renk çiftlerini birlikte karşılaştır. Forma tercihi maç kaydına yazılmaz. Gol öncesi yükselme sadece animasyondur. Lig logosunda turnuva kimliği önceliklidir.

## V406 · Codex

T-586. Baskı hareketini momentum ve olaylardan türet. Devre arasında sahayı dengele. İstatistik ve momentumda ikinci rengi dolgu, ilk rengi kontur olarak kullan. Çoklu maç görünümünü koru.

## V405 · Codex

T-585. Portekiz başlangıç penceresi yalnız tarihli sonuçları kullanır. 14 yeni kulüp için ESPN armaları ve çevrimdışı küçük kopyalar. OpenFootball sezonları ve ESPN tarih eşlemesi. Açık pazarı olmayan kupa maçı uydurulmaz. Sıralama ağırlığı değişmedi.

## V404 · Codex

T-584. Kupa yılları bitiş yılıdır. Lig puanları maçlardan, averaj ve gol sırasıyla hesaplanır. İdari cezalar hariçtir. Tarihsel simülasyonlar ligler arası güç düzeltmesi olmadan ayrı tutulur ve tahmin geçmişine yazmaz.

## V403 · Codex

T-583. Kişisel skor analizden ayrı etiketlenir. 90 dakika gol akışı doğrulanır. Özel skor uzaktan yayımlanmaz.

## V402 · Codex

T-582. FotMob kalıcı yönlendirmesi aynı alan, lig kimliği ve sayfa türünde bir kez izlenir. Video tercihi maç ve sürüm bazında tarayıcıda tutulur. Analiz kaydı korunur.

## V401 · Codex

Takım kimliği ile doğrulanan arma öncelikli. Önce yerel dosya, sonra gömülü yedek, küçük arma ve arşiv denenir. Kaynak bulunamazsa kullanıcıya o oturumda görsel seçme olanağı sunulur.

## V400 · Codex

Günlük arşiv taramasının sırası her cron çalışmasında ilerler. İlk veriler yalnız görüntüleme içindir. Zamanlanmış işin sunucu günlükleri olmadan önceki atlamanın kesin nedeni bilinmiyor.

## V399 · Codex

İstanbul başlama gününe göre her turnuvanın hafta veya tur maçları gruplandırılır. Günlük liste matchday-view dosyalarında tutulur. fm_rounds yalnız kapanmış haftaları sunmaya devam eder.

## V398 · Codex

Eksik ilk 11 için önce aynı maçın kadro kaydı denenir. Bulunmazsa yalnızca kilitli simülasyonda temsili numaralar kullanılır. Ham veriye ve oyuncu analizine aktarılmaz. Yeni kadro bilgisi mevcut ortak kaydı değiştirmez.

## V397 · Codex

Oyuncu değişikliğinde el hedefi ve rota aynı SUB_EXCHANGE_X değerini kullanır. Çizim hataları frame-render olarak süreyle bildirilir. WebGL ve depolama kurtarma yolları korunur.

## V396 · Codex

Desteklenen 22 turnuvada resmî model kaydı tek kaynaktır. Eski video veya özel skor yalnız ayrı ve farklıysa gösterilir. Sonradan gelen haber zaten kilitli tahmini değiştirmez. Kupa stüdyosu ortak veri olmadan bağımsız tahmin üretmez.

## V395 · Codex

Model, kulüp ve öğrenme hesapları yalnız maç öncesi sunucu tahminini kullanır. Video ölçümü yalnız yayımlanmış veya başarıyla dışa aktarılmış kayıtları sayar. API prediction alanı V394 uyumluluğu içindir. Yeni arayüz modelPrediction ve videoPrediction okur.

## V394 · Codex

İlk başarılı maç öncesi dışa aktarım karşılaştırmada korunur. Model girdileri ve sonuçlar ayrı kalır. Eski stüdyo kayıtlarında yalnız tek anlamlı skor kullanılır. Kullanıcının 17 Aralık videoları ile doğrulanan eşleşmeler maç kimliğine ve saate bağlıdır.

## V393 · Codex

Skor dağılımını sivriltme. Ek kalibrasyon eğitim ve sonraki zaman diliminde ayrı ayrı başarılı olmalı. 90 dakika skoru tur kararından ayrıdır.

## V392 · Codex

Seri penaltılarda vuruş sırasını ve rastgele sayı akışını korumak için tercih edilen ayak verisini toplam eşitlik halinde yükle. Son sahnenin karelerini ve kutlama sürelerini sakla.

## V391 · Codex

İstatistiklerin maç öncesi ortalama hatası ile video senaryosu ayrıldı. Haftalık ölçüm ve doğrulama sınırları V391-analysis.txt içinde. Elle değişen skorlar arşive eğitim örneği olarak eklenmez.

## V390 · Codex

Kapanışta görsellerin benzersizliğine göre eleme yapılmaz. Her sorunun sırası korunur. Çok sayfalı kapanışlarda sayfa başına en az üç saniye ayrılır.

## V389 · Codex

Dosya numarası toplu dışa aktarma için korunur. Puan görünürlüğü mevcut score=none değerini kullanır.

## V388 · Codex

Klasik kapanış varsayılan kalır. Kapanışın süresini kullanıcı değiştirebilir. Sıfır saniye kapanışı kapatır.

## V387 · Codex

Arma seviyeleri sabit yüzdelere bağlı değil. Tanınırlık için örnek kulüpler, kupa ve maç geçmişi ile uluslararası karşılaşmalar kullanılır. ESPN takım numaraları 131282, 17939 ve 21583. Üretici sadece kontrol edilmiş dosya özetlerini kabul eder.

## V386 · Codex

Seviyeler filtre öncesi her tür içinde tanınırlık, sezon ve soru özelliklerine göre sıralanır. Ölçülmüş doğru cevap oranı değildir. Ek armalar football-logos/football-crests 888c1d3 kaynağından 16 pakette gerektiğinde yüklenir. Marka hakları kulüplere aittir.

## V385 · Codex

İki güncel lig kaydı eşleşmeden seviye atanmaz. Seviye başına 0,28 log düzeltmesi 0,82 ile sınırlı ve piyasa ağırlığıyla azalıyor. Toplam gol beklentisi korunur. Bunlar başlangıç katsayılarıdır. Gelecek turlarda geriye dönük sınama gerekir.

## V384 · Codex

T-564. Maç öncesi xG varsa takım gücü etkisi azaltılır. Bağlam katsayısı en fazla ±0,21. Bu başlangıç ayarıdır. Hedef skoru serbest oyun kararlarına sokma.

## V383 · 2026-12-15 · Codex

T-563. Ayak basış anında erişim sınırı aşılınca kilit yeniden kurulmaz. Yük kademeli aktarılır. 5v5 savunma hedefi yalnız iki takımlı düzende devreye girer. 11v11 serbest oyunda açık koridorda erken şut değerlendirilir. Yayınlanmış skor defteri, görüntü oranı ve kamera kodu korunur.

## V382 · 2026-12-15 · Codex

runningTouch yalnız 11v11 akışlarında çağrılır. Pas, şut ve alım temaslarına yaklaşınca ek mesafe söner. Ortak ballAtFoot, video kodlayıcısı ve kamera ayarları korunur.

## V381 · 2026-12-14 · Codex

Turnuva dışı takım kanıtı için kupa 0,55, süper kupa 0,35, lig veya Avrupa maçından kupaya 0,75 başlangıç ağırlığı. 120 gün yarılanma. Kadro değeri en fazla 0,018 ve puan 0,006 log gol katsayısı. İki tarafta da en az 14 değer ve %70 kapsama gerekir. Bu başlangıç parametreleri ileri tarihli sonuçlarla izlenmeli. Manuel video skorları kalibrasyon verisi olmaz.

## V380 · 2026-12-14 · Codex

Bülten armaları için bilinen İddaa PNG adreslerini kullan. Eksik logoları tekrar dene. Dinamik logoları sürüm paketinden ayrı tut. Türkiye Süper Kupası yarı final ve finali tek maç uzatma kuralını kullanır. Bilinmeyen finalistleri üretme.

## V379 · 2026-12-13 · Codex

Dışa aktarım başında her dil için maç dizisini sabitle ve düzenlenen skorları gol akışıyla karşılaştır. Senaryo hatasında özgün tahmine sessiz dönüşü engelle.

## V378 · 2026-12-13 · Codex

Video skoru düzenlemesi tahmin arşivine yazılmaz. İlk kaydın gol sırası yalnız orijinal skora aittir. Kişisel senaryo yeniden oluşurken dışa aktarım kilitlenir. Eski ve gecikmiş yanıtlar uygulanmaz.

## V377 · 2026-12-13 · Codex

Devre başına en geç gol esas alınır. Düdük için gerçek zamanda en az 1,65 saniye bırakılır. Sevinç sesi 120 ms önce sıfıra iner. Oyun saati devre sonunu aşmaz. Aynı anda birden fazla maçta gol olursa bekleme süreleri toplanmaz.

## V376 · 2026-12-12 · Codex

NBA haftası New York pazartesi, EuroLeague tur ve aşama bazlı. Son kayıtlı maç önü tahmini, uzatma dahil video skoru ile karşılaştırılır. Eksikler isabet hesabına girmez. Takım başına ortalama mutlak hata raporlanır. Tam haftaların hataları 60 gün ölçekli üstel ağırlık ve küçük örneklem azaltmasıyla hücum, savunma ve saha tarafına dağıtılır. Ek düzeltme takım başına en çok üç sayıdır. Mevcut sezon formu ayrı güncellenir.

## V375 · 2026-12-12 · Codex

V374 ortak 10 dakika gösterimi kaldırıldı. Periyot ilerlemesi ortak, NBA 720 ve EuroLeague 600 saniyeden başlar. Uzatma 300 saniyedir. Gizli cevap süresinde yorum çağrısı gösterilir. Kapanışta resimler atlanır ve cevap sesi çalınmaz.

## V374 · Zaman ve veri kapsamı

Karma basketbol ortak ilerlemeyi 10 dakika üzerinden gösterir. Tek ligde NBA 12, EuroLeague 10 dakika ve uzatma 5 dakika kalır. Quiz, tarihsel anlık görüntülerden üretim yapar. Canlı futbol analizi ve özel depolamaya yazmaz. CC BY-SA veri türevleri kaynak ve lisans metniyle birlikte dağıtılır.

## V347 · Kapanan değerlendirmeler ortak tahmini günceller

Başlamamış bir fikstürün yayımlanması güncellemeyi kilitlemez. Maç başladıktan sonra tahmin korunur. Kupon güncel dağılımı piyasa oranlarıyla birleştirir.

## V346 · Yayımlanan tahmin ve maç önü güncellemesi

İlk yayımlanan 1X2, skor ve tekrar arşiv kaydı olarak saklanır. Sonradan kapanan UEFA verisinden üretilen yerel lig analizi maç öncesinde ayrı kaydedilir. Avrupa sonuçları yalnızca ilgili kulübün puanlanmış maçlarından küçük bir katkı verir.

## D-082 · V312 · Kendi kuponlarında analiz yok; zaman aşımı sayfa meşguliyetini saymaz

Kullanıcının kendi kurduğu kuponlar yalnız seçim, oran ve toplam oranı gösterir: ihtimal, risk seviyesi, gerekçe ve "kişisel seçim" ibaresi yazılmaz. Video dışa aktarma beklemelerinde geç tetiklenen zamanlayıcı (ana iş parçacığı uzun bir kare çizdi) iş askıda sayılmaz; süre bir kez daha verilir.

## D-081 · V311 · Kalite yalnız kodlamadan artırılır

Video kalitesi iyileştirmeleri sahne, ışık, logo parlaklığı veya model ayarlarına dokunmadan yapılır: çözünürlük, bitrate, H.264 seviyesi ve süper örnekleme. 1440p kaplamaları 1080 mantıksal koordinatta çizilip ölçeklenir; böylece yerleşim tüm çözünürlüklerde aynıdır.

## D-080 · V300 · LaFAN1 profili ve yetkili önizleme

V288 yerel deneyinden sonra V300, kullanıcının özel video üretimi için profilin şifreli kurulumunu ekler. Ham BVH ve açık profil GitHub'a veya genel site dosyalarına konulmaz. Kurucu AES-256-GCM paketini özel kurulum koduyla açar. PHP profili belge kökü dışında saklar. Tarayıcı yalnız imzalı, süreli oturumla erişir. V299 simülasyon kökü, darbe ve skor otoritesi korunur. [Ubisoft veri kaynağı](https://github.com/ubisoft/ubisoft-laforge-animation-dataset)

## D-079 · V289 · Futbol temasları, açık kale ve zemin

Şut fırsatı kalecinin merkeze uzaklığıyla değil, top ile kale ağzının farklı noktaları arasındaki koridorlarla hesaplanır. Uygun açı ve mesafede açık kale, fiziksel vuruşa öncelik verir. Top sürme, ilk temas, animasyon ve sonuç aynı kayıtlı konumu paylaşır. LaFAN1 hareketlerinin kamusal yayın kapsamı D-078'e bağlıdır. Sekme dönüşü yalnız bu değişikliği kullanan motorlarda açılır.

## D-078 · LaFAN1 yerel hareket değerlendirmesi

Ubisoft LaFAN1'in CC BY-NC-ND 4.0 koşulları yerel, ticari olmayan türetmeye izin verir. Arşiv, uyarlanmış eğriler ve deneme videosu repo ile sunucu paketlerinin dışında kalır. Uyarlama aracının kodu ve kullanım notu GitHub'dadır. Arşiv [Ubisoft](https://github.com/ubisoft/ubisoft-laforge-animation-dataset) kaynağından alınır ve dosya SHA-256 değeri yerel çıktıya yazılır. Yayın için ayrı izin gerekir. [Lisans metni](https://creativecommons.org/licenses/by-nc-nd/4.0/legalcode.en)

## D-077 · V284 seçili hava, görünür kar ve tribün sesi
Hava açıkça scene.create({weather}) ile verildiyse sayfanın yerel seçimi otoritedir; ortak preference yazımı bu sahneyi değiştiremez. Yalnız weather verilmeden oluşturulan normal maç/penaltı/FK sahneleri sayfaya özel v2 tercihini izler. Eski tek global v1 kar kaydı taşınmaz; index.html/index.php aynı anahtardır. Programatik render-recipe tercihi dropdownu da günceller. Hava değişiminde duran ön izleme aynı karede yeniden çizilir; eski fizik/export geçersizleşir ve yeniden Hazırla gerekir. Bowling kapalı salonda clear kalır.
Kar yüksek kameranın Ykonumuna sarılmaz: dünya/masa zemini üstündeki hacimde yağar. Yakın taneler solar, boyut9px ile sınırlıdır; yüksek kamera için sis başlangıcı140m/far en az360m, yağmur85m/far en az265m; exp2sis yoğunluğu da sınırlıdır. Karda beyaz top paneli turuncu olur, clear tüm orijinal değerleri geri yükler. Çözünürlük/kamera/AA düşürülmez.
Langırt ABAiki-çubuk döngüsü1.5s veya son gerçek oyuncu teması1.45süstünde kalırsa mevcut açık kısa deadball/servis yoluna girer. Yakın ve gerçek kale uçuşunun son.45s bölümü korunur; canlı topa gizli kuvvet/skor kotası eklenmez. Finalde fizik çubukları o anki açıda donar; ortak sunum kutlaması sabit açıdan başlar.
Ayak basketbolunda crowd equal/home/away yalnız sunumdur: yakın48seyircide24/24,36/12,12/36; stadın takım renkleri ve doğru kazanan tepkisi. Orijinal game cheer aynı kalır; sayı gain=.10+.28*pay, final=.20+.56*pay; beraberlikte kazanan tezahüratı yok. Preview ve MP4 aynı eventgain değerlerini kullanır; analiz/seed/atış fiziği değişmez.

## D-076 · V283 skor çeşitliliği sonuç arayarak değil temas/tepkiyle
Kalecinin240Hzkusursuz hizası ve açıdan bağımsız yanal vuruş hedefi çok fazla0-0üretiyordu. Ayak temasını gerçek kale vektörüne taşıyan çubuk kayması, rol/nitelik/tohum gecikmeli gözlem ve bounded tempo/form kullanılır. Aynı code aynı kaydı verir; Scenario.draw/sonuç-redraw/gol kotası yok. Popülasyon regresyon eşikleri runtime skor şartı değildir. Gerçek maç tahmini/analizi değişmez. Sıkışma denetimi hızdan bağımsız dar x/z/y hacmini de kapsar; ölü top açık kısa servisle döner, canlı topa kaçış itkisi eklenmez.

## D-075 · V281 Langırt kutlaması sunumdan yönetilir
Kayıtlı fizik ve sonuç değiştirilmez. Finale-only bir sunum frame’i kazananın çubuk açı/kaymasını ve taraftara bakışını üretir; ortak CelebrationPack sadece üst gövdeyi oynatır. Gerçek ölçekli bel pivotu şafta sabitlenir; figürler yürüyemez. V280kamera ekseni sabit kalır, hedef kendi tribününe yumuşak kayar; sonuç3.8s sonra. Beraberlikte sunum dönüşü/tribün reaksiyonu yok, tam sonuç hemen; son gol reaksiyonu finalde taşınmaz. İsimli kısa anlatım gerçek son temastan ve çubuğun GKrolünden türetilir; kaleci olmayan blok kurtarış diye uydurulmaz. CanlıV279bulunduğu için küçük paket --base279ile iki sürümü birlikte taşır; installer testleri explicit NEXT90_UPDATE_BASE ile aynı kurulu sürümü simüle eder.

## D-074 · V280 Dev Langırt kararlılığı
Dönen figürün uç noktaları kamera mesafesini kare kare değiştirmesin. Sabit kamera eksenleri/koruma hacimleriyle önceden 30 Hz hesaplanan hedef/yön/mesafe, tam zaman interpolasyonuyla kullanılır. Kamera LOD veya çözünürlük azaltmaz. Zemin boyası katmanı derinlikten ayrılır; metalin keskin parıltısı azaltılır. Top görseli %18 büyür ve alt yüzeyi zemine göre yükseltilir; fiziksel ortak top yarıçapı değişmez.
Fiziksel taçlı yatak orta çizgide45mm, kenarlarda13.5mm: gerçek geometri/yerçekimi ortak BallAero üzerinde; gizli kurtarma itkisi yok. Yalnız bu eğimli yatakta rollingStopSpeed=0 kullanılır, ortak motorun varsayılan .02m/s durma eşiği bütün diğer modlarda aynı kalır. Yavaş top/1s dar bölgede kilitlenme kısaca görünür yeniden başlatılır; saat durur. Kale arkası .035 sekme ve derinlikte hız sönümü topu filede tutar; son düdükle aynı anda gol olursa gol beklemesi tamamlanır.

## D073 · V279 · sürümden bağımsız küçük güncelleme teslimi
V278 kurucusu artefaktı korunur; üretici artık VERSION, --base, --landing ve --out üzerinden çalışır. Her sürüm yeni özel 96bit kod dosyası, kamuya açık SHA256 özetli PHP ve değişen kanonik dosyalarla teslim edilir. Config/env/private/credential yolları üreticide reddedilir; yanlış document root'ta kurucu yazmaz. Model paketini yeniden taşımadan kurulabilen bu yöntem kullanıcının kalıcı tercihidir. Şu anki üretici kod/metin manifestine yöneliktir; yeni ikili varlık taleplerinde yalnız değişen varlıklar için açık izin listesi/test genişletmesi gerekir. Kalıcı yönetim paneli veya otomatik canlı sunucu dağıtımı eklenmedi.

## D072 · V279 · çubukla sınırlı fizik ve ayrı langırt arenası
Tam futbol sahnesinin içine küçük bir saha yerleştirmek yerine yükseltilmiş masa, görünür ayaklar, cepli kaleler, mekanik bağlantılar, stadyum kabuğu ve ortak instanced taraftar sistemi kullanılır. Ortak futbolcu/forma/yüz/animasyon/VideoCore korunur. Fizik, BallAero üzerine yalnız kinematik çubuklar ve temaslar ekler; aynı çubuktaki figürlerin dönüşü/kayması ortaktır. Sayısal kanonikleştirme, Node ile Chromium'da yaklaşık39.saniyede ayrışmaya başlayan eski temas yolunu eşitler; çıktı seçme/yeniden skor arama değildir. 60Hz ve temas anı kaydı sekme köşelerini korur. Duran/masadan çıkan top açık yeniden başlangıçla bırakılır, gizli kaçış itkisi verilmez. Ortak sevinç paketinin yalnız üst gövdesi kullanılır; figürün kökü/ayakları çubuktan ayrı yürümez/zıplamaz.

## D071 · 2026-12-01 · Kopya üretmeden küçük Hostinger güncellemesi
ZIP çıkarıcının aynı isim çakışması davranışına güvenilmez. V278 için tek PHP, V276→V278 değişen30metin dosyasını kendi içinde taşır; yalnız kanonik yolları yazar. Kurulum anahtarının yalnızSHA256özeti depodadır;96bit rastgele anahtar yalnız özel sohbet/yerel geçici dosyada kalır. GETsalt okunur, POSTanahtar zorunlu, sürüm düşürme/yol/symlink/temel kurulum kontrolleri vardır. Bütün dosyalar hazırlanıp doğrulanmadan kanonik dosyaya yazılmaz; renameile değiştirme, kısmi hatada geri yükleme ve public_html dışı0700yedek vardır. Başarıda561manifest özeti doğrulanır ve kurucu kendini siler. Model/özel veri dosyaları pakete girmez. Bu kendi sürümüne özel dağıtım aracıdır; genel web üzerinden uzaktan komut/indirme çalıştırmaz. İleriki sürümler kendi kurucu ve yeni özel anahtarını üretmelidir.

## D070 · 2026-12-01 · Ayak basketbolu kayıtlı atış kapışması
Footbasket bağımsız BallAero kopyası veya futbolcu/video stüdyosu kopyası kullanmaz. Yeni engine yalnız pota temaslarını/kuralları ve deterministik atış takvimini ekler; ortak footvolley-ui seçim/scene/pipeline yoluna üçüncü spor olarak bağlanır. Etkinlik, antrenman eğlence modelidir, resmî maç tahmini değildir. İçe aktarılan haftalık XI/sources değişmez; poz/kimlik için geçerli XI sahne iskelesi üzerine seçilen sporcular saha slotlarına kurulur. Puan yalnız gerçek tam aşağı çember geçişinden gelir; rastgele sonucu seçip topu sonuca uydurma yok. Varsayılan kısa atış formatları kullanıcı örneklerini korur; eşitlik beraberliktir, otomatik sahte tiebreak yok.

## D069 · 2026-12-01 · V276 spor entegrasyonu ve lig beraberliği
Yeni bağımsız turnuva/video motoru yok: mevcut Competition.prepare/fixtures/standings/exportParts/exportSlice kullanılır. Araba/futnet fizik kayıtları kendi mevcut motorlarından, sunum aynı ortak modüllerden gelir; seçilen oyuncu ve forma kayıt üzerinde saklanır. Lig beraberlik bayrakları opt-in'dir, bağımsız modların varsayılan kuralları değişmez. Futnet4–4anında durur, kupada5–4geçerlidir; penaltı ligi tam10atışı bitirir. Sezon şampiyonunun görsel kutlaması son maçın fizik sonucunu değiştirmez. Tek renderer sahipliği ve ihtiyaç dışı car tracking verisinin üretilmemesi mobil bellek yükünü sınırlar.

## D068 · 2026-11-30 · V274 kontrollü hava oyunu ve özgün hafif varlıklar
Mevcut metre/60Hzmotoru korunur; yer/boost/açı/varış fiziken uygunsa bir takımda bir planlı hava pilotu ayrılır. Hava boost'una fazladan yapay yerçekimi telafisi yoktur; hitbox gövde yönelimini izler. Gol sonrası aynı fizik inişi sürdürürken saat durur. Genel taşıt/yıpranmış top paketleri yerine seçilen kit/arma/isim/numaraya uyarlanabilen özgün küçük varlık kodu kullanıldı; yeni ağır model/motor paketi yok. Aylık bu sürümde yalnız plan; kullanıcı önce bilgi istedi, runtime eklenmedi.

## D067 · 2026-11-30 · V273 yakın aksiyon kadrajı
Kullanıcı V272 tüm-araba-fit çözümünü fazla uzak buldu. Canlı kamera için bütün arabaları görünür tutma şartı kaldırıldı; top/yakın mücadele esastır, uzak araba kadraj dışında kalabilir. Yakın kamera hedefi ve zoom maç zamanında önceden yumuşatılır. İsimler3Dtextureyerine çıktı tuvalinde sabit27px; 1080p ön izleme seçildi. Saha fiziği/ölçekleri değişmez. Hız seçimi kullanıcı isteğiyle0,1adımlı ve oynatıcının hemen altındadır.

## D066 · 2026-11-30 · V272 araba futbolu ve sıra otoriteleri
Kale sıkışması ışınlama/reset/sonuç değiştirme ile çözülmez; geri direksiyon ve histerezis, çıkış rotası, fiziksel toparlanma kullanılır. C++/WASM simülatörü bu küçük düzeltmeye büyük bağımlılık olarak eklenmez. Driver görselleri bağımsız silindirlerden ortak futbolcu/forma/kafa/rig sistemine taşınır; kaynak ölçümler aynı. Sıra seçimleri tek ortak yardımcıyla karşılıklı değişir; fizik motoru kullanıcı sırasını11tekil kadro kimliğiyle doğrular. Maç saati motorun aktif saati, tekrar göstergesi gol anının sabit saatidir. Süre/hız seçimi skor yeniden üretmez.

## D065 · 2026-11-27 · V260 gerçekçi vücut oranı tek modülde
Bacak/kol uzunlukları ve genel ölçek yalnız `assets/body-proportions.js` (Next90Proportions) içindedir: uyluk=kaval (Drillis–Contini, diz kalça–ayak bileği ortasında), bacak ×1,33 (ayak bileği→kalça), kol ×1,2; üst gövde aradaki fark kadar kaldırılır ve tüm vücut tek tip ×0,8896 ölçeklenir → her oyuncu gerçek boyunda kalır, kafa boyun ~%13'ü, omuz/kalça genişliği gerçeğe yakın. Animasyon kodu eski birimlerde yazmaya devam eder: mutlak bel yüksekliği `Next90BP.waist()`, çömelme/düşme mesafesi `Next90BP.drop()`. Tam gövde GLB ve paylaşılan anatomi dosyaları değişmez; bağlama pozu yüklemede deri ağırlıklarıyla (body shapes/baskı UV/saç kesimleri eski uzayda hesaplandıktan sonra) uzatılır. Yeni mutlak bel yüksekliği yazan kod mutlaka waist() kullanmalı.

## D064 · 2026-11-26 · V256 hareket kaydı yalnız sunum katmanında
Hareket kaydı yalnızca yürüme/koşu sunum pozunu şekillendirir; maç motorunun kök hareketi, adım evresi (geçmişten bağımsız 1,42 m), temas/şut/kafa/kaleci pozları ve geri sarma tutarlılığı aynı kalır. Kayıttan yalnız evreye normalize ortanca eğriler yayımlanır (CC BY 4.0 100STYLE atıflı; CMU şartları). Ayaklar IK ile basmaya devam eder; salınım genliği motor adımına normalize edilir. Kalça yüksekliği gerçek diz büküm açılarına göre yükseltildi (eski çömelik duruş kaldırıldı). Sonraki iyileştirme adayları: hıza bağlı adım uzunluğu (evre tasarımı değişeceği için ayrı karar), dönüş/ani duruş klipleri.

## D063 · 2026-11-26 · V255 bölgesel gövde ve eklem düzeltmesi
Oyuncu fiziği tek tip ölçek yerine paylaşılan gövde üzerinde üretilmiş bölgesel göreli morph'larla verilir; üretim çalışma zamanında deterministiktir (asset değişmez), kalınlık kemik eksenine diktir ve boyun/kafa vertex'lerine dokunmaz (gerçek kafa uyumu korunur). Profil FC 26'dan türetilmiş 3 katsayıdır (ham puan yok); kullanıcı ve incelenmiş görünüm kazanır. Diz/dirsek LBS hacim kaybı açıya bağlı düzeltme morph'larıyla ölçülerek telafi edilir (düz kalınlığa ±%1). DQS veya yeni iskelet bu aşamada eklenmedi (kemik ölçekli matrislerle uyumsuzluk riski). Sonraki adım: CMU (ticari ürün içinde serbest, ham satış yok) ve 100STYLE (CC BY 4.0) koşu/yön değiştirme hareket kayıtlarının 53 kemikli iskelete aktarımı; SMPL/AMASS/NC setler kullanılmaz.

## D062 · 2026-11-26 · V254 otomatik vücut yapısı kaynağı
Vücut tipi kaynağı topluluk tarafından yayımlanmış EA FC 26 oyuncu veri setidir (GitHub EAFC26-DataHub; Kaggle FC26_20250921 ile aynı dosya). Yalnız üç sınıflı render kategorisi (ince/atletik/kaslı) türetilip saklanır; ham CSV ve EA puanları depoya/yayına girmez. Eşleşme birebir doğum tarihi + soyadı + tek satır; aksi halde varsayılan atletik kalır. Mevcut ölçüler (ESPN boy/kilo) değişmez; incelenmiş görünüm ve kullanıcı ayarı her zaman kazanır. PES vücut sürgüleri bu ortamdan erişilemez (oyun dosyası/engelli indirmeler); erişilirse ayrıntılı oran katmanı ayrıca değerlendirilir.

## D061 · 2026-11-26 · V253 bozuk kafa kaynağı ve video ana kopya kalitesi
Kaynak klasöründe kendi yüz dokusu olmayan PES kafaları (tüm deri yalnız alfa-testli kafa kabuğu → yüzde delik) runtime'da gösterilmez: görsel incelemede kurtarılabilen (Ronaldo) deri opak + yalnız yüz bölgesi blok yumuşatma ile onarılır, geometri aynı; kurtarılamayan (Miretti yalnız göz, Stojković beyaz iris, Harrison çizgili doku) manifest `disabledReason` ile kapatılır, oyuncu standart kafayı kullanır, başka oyuncunun yüzü takılmaz. tests/head-integrity.cjs opak deri olmayan yeni kafayı reddeder (incelenmiş istisna listesi: Bernal, Slonina). Video: tüm modlarda dışa aktarma sahnesi 1,5× çizilip yüksek kaliteli küçültmeyle 1080 tuvaline kopyalanır (telefon/lite 1×, SEKME_EXPORT_SS ile 1–2); 1080p60 masaüstü 40 Mbps, telefon 24, 30 fps 28. Gerekçe: 1× çizimde çim/çizgi/forma alt-piksel ayrıntısı kare kare titriyor ve kodlayıcı bitlerini bu gürültüye harcıyordu; 2× referansa PSNR 1× ≈32 dB → 1,5× ≈37 dB. Maliyet: dışa aktarma çizimi ~2,25× piksel (süre artar), dosya ~1,7× büyür.

## D060 · 2026-11-26 · V252 sayı, senaryo ve görünüm otoriteleri
Geçerli alıcı sekmesi fizik olayından okunur; daha sonraki dış sekme ilk inişi yeniden sınıflandırmaz. Senaryo kodu yalnız deterministik eğlence akışını değiştirir, korunan gerçek analiz payload'ına yazmaz. Salah düzeltmesi kimlik-korumalı render profili olup ölçüm/kadro/model dosyasına yazılmaz; manuel özelleştirme önceliklidir. Bilinen turnuva başlıkları ortak Match sözlüğünden çizim dilinde çözülür, kullanıcıya ait özel ad çevrilmez.

## D-059 · 2026-11-26 · V251 — all installed club squads, selective800MB RFH cap
The user clarified that all represented leagues and tournaments must be covered, beyond the initially named67priority profiles. Preserve those priorities and extend planning/auditing to every installed club profile (180clubs, plus explicitly missing Antalyaspor entry). The guarded dry run found1,208additional same-club source identities,523first-team candidates. Normalising only legal FC/FK/RSC/etc club prefixes recovers213more (69first-team), notably Anderlecht/Crvena zvezda; Manchester City/United and Red Star/Crvena zvezda remain distinct. Raise the RFH-family cap400→800million bytes to permit this explicit scope; keep per-file<2MB, bounded geometry and on-demand scene loading. This increases deployment size; raw archives and RFH files remain temporary and are excluded from the repository. Document measured final bytes and unresolved identities instead of claiming all players have a reviewed real model. Existing binary hashes must remain unchanged.
Runtime/import identity comparisons normalise ISO timestamps to full birth days without relaxing name/ID or ambiguity checks. A configured PES rebuild preserves every independent source family. Maker bit128 on face_bsm_alp is opaque skin, not a hair-alpha mask; the Batrakov pilot exposed and rejected the initial transparent-skin conversion before release.

## D-058 · post-V250 — priority-club source budget400MB
The user requests completing every major league's big-club players. V250 has1,081models and the RFH source family uses~218MB. The guarded existing extension plan yields465additional identities (205current first-team rows), estimated139.5MB. A further98reviewed name/club spelling matches and corrected ID-collision skips need additional room; the initial360MB estimate would omit legitimate available players. Raise the RFH family cap260→400MB, keeping<2MB per model, existing geometry/identity checks, on-demand loading and compressed portable assets. All previous binary hashes must remain unchanged; no full ZIP/plugin/game archive ships. Real counts/bytes are measured after conversion; do not claim every player complete if the source/identity review still has gaps.

# DECISIONS — teknik karar kaydı

## D-056 · 2026-11-25 · V246 — render compatibility workaround
The user's Windows/Chrome screenshot has curved white pitch streaks. The same public PSG–Roma seed/lineups/time with moving preceding frames does not reproduce the defect on SwiftShader. Remove V244's custom half-float multisample resolve and render HDR directly into single-sample composer targets; retain SMAA, HDR, palette, fixed buffer and existing camera/physics. Also replace reversed GLSL smoothstep edges in pitch-paint, camera flashes and weather/studio particles (undefined per GLSL) with an equivalent ordered expression. This is a driver-sensitive workaround, not proof of the original GPU root cause or a physical Windows retest.

## D-055 · 2026-11-25 · V246 — profile identities and bounded head imports
Static squads omit Dembélé/Dybala even though verified player profiles and source CSV include them. Extend import planning to32 priority-club profiles with unique full DOB, explicit name/alias and club evidence. Existing binary heads can receive verified additional IDs; runtime provider-ID fallback still requires DOB plus explicit name and uniqueness. Never change current squads, forecasts or another person's model. Recycled source IDs get a separate fm27-UID asset key.
181 new heads add55,589,176bytes; all885 existing hashes stay unchanged. Increase the RFH-family total budget180→260MB (actual~213.8MB), keeping per-model<2MB. Offline locked-border normal/UV-aware face index simplification has0.2% error bound; hair1%. Three visually reviewed dense heads remain under the existing80k runtime cap; other new heads<35k. No individual new asset exceeds12MB. Source gaps retain their own image/general appearance.

## D-054 · 2026-11-25 · V245 — selective RFH head source
Use read-only bounded ZIP byte ranges, oldest→newest patches and current CSV player allowlist; no full8.9GB archive or FM plugin/game install. Keep existing332heads, select missing big-club squads then one starter for other uncovered clubs, bind unique name/reviewed club to current game ID/DOB. Source CSV has no DOB; do not invent it. Reject ambiguous/different-club identities and >2MB/35k-triangle sources; preserve own portrait. Additional runtime assets budget180MB (accepted158.2MB). No separate renderer, skeleton, animation authority or fallback to another person's face. Reproduce via head-import tools; --reuse PES rebuild preserves RFH entries or fails on collision. Hair-only attribute-aware simplification may use locked card borders and <=1% error; face stays within original quantisation only. Close-up visual rejection overrides a valid mesh: disable Lukeba hair-card artifact in the import plan. Batrakov inaccessible source/Fábio dense head/Lukeba visual source remain an explicit data queue. Evidence research/fm27-v245.

## D-053 · 2026-11-24 · V244 — temporal stability before further faces
**Decision:** Correct final-camera ownership, screen-frequency filtering and post-process allocation/disposal before increasing texture resolution or blaming media uploads. Multi-sample only the desktop scene target; post ping-pong stays single-sample. Mobile keeps allocation bounds, using an edge filter in its existing pass. Tile view offsets must not change per-seat LOD or label projection. Include camera mode in the deterministic smoothing cache. Preserve physics/seed/rosters and emerald palette.24/20Mbps and1s/cut keyframes trade~33%desktop/~25%mobile larger video output for motion headroom; no frame/resolution reduction. Dispose all owned post passes on close/fallback, not only Composer. Findings/evidence/limits in research/temporal-v244.
**Order:** User confirms full-image fluctuations are present in downloaded11v11 as well as other modes. T-399 first, T-400 missing real heads next; Aylık waits. RFH archive research is a queued source investigation; no incomplete conversion is counted as a real head.


## D-052 · 2026-11-24 · V243 — kimlikli kafa, yaka uyumu ve kararlı aktif oyuncu kalitesi
**Karar:** Fotoğrafı model saymadan gerçek ID/ad/DOB eşleşen kafaları ortak oyuncu gövdesinde kullan; eksikte kendi portresini koru. Yüz/çene/saç sabit, yalnız alt boyun gerçek yaka ve neck_01 hareketine uyarlanır. Gerçek forma/ten/animasyon aynı aktörde kalır. Başka futbolcunun yüzü vekil olmaz.
**Kalite:** Aktif oyuncu/yedek değişim gövdesinin mesafe LOD'u sabit; forma yazıları kalite profiline göre bir kez boyutlanır. Kamera hareketinde basit modele/512yazıya ani düşüş engellenir; performans için saha dışı/seyirci LOD ve mobil güvenli profil kalır. Motor RNG/fizik/analiz yetkisi değişmez.
**Boyut:** 332gzipGLB toplam188,805,730byte; tek varlık12MB üstü yok. Kaynak arşiv/ham GLB ve bağlı olmayan deneysel hareket verisi yayımlanmaz. 39kanıtlı kullanılmayan tarihî medya immutable commit URL/hash ile arşivlenir; tercihli ayak JSON'u aynı63,031kaydı taşıyan JS literaline tekilleşir, Node metadata API'si korunur. Bu HEAD/ZIP temizliğidir, geçmiş Git objeleri silinmez. Ham varlıkları içeren yerel WIP geçmişi yerine temiz origin/main tabanlı optimize görünüm yayımlanır.
**Sınır:** 332model bütün takımların bütün oyuncuları değildir; coverage sayfası gerçek/kendi fotoğrafı/genel ayrımını gösterir. Yeni Mixamo/Quaternius locomotion entegrasyonu yok; fiziksel telefon/Safari teyidi yok.

Biçim: `D-NNN · tarih · ajan · durum (kabul/değişti/iptal)` — karar, gerekçe, sonuç.
Bir kararı değiştiren yeni kayıt eskisini anar; eski kayıt silinmez.

## D-001 · 2026-11-07 · claude · kabul — Kanonik dosya adları, sürüm kopyası yok
**Karar:** `assets/<ad>.js` tek dosya; önbellek kırma `?v=<sürüm>` ile. `*.vNN.js` ve
`next90sim-vNN.html` kopyaları silindi, eski adresler `.htaccess` ile 301.
**Gerekçe:** Aynı dosyanın 5–9 özdeş kopyası vardı; hangi kopyanın canlı olduğu belirsizdi ve iki
ajan farklı kopyaları düzenleyebilirdi. **Sonuç:** −200+ dosya; testler sürümsüz adlara bağlı.

## D-002 · 2026-11-07 · claude · kabul — Üç stüdyo tek sahne/fizik altyapısı
**Karar:** Serbest vuruş için ayrı 3D motor yazılmadı; `SekmeScene` + poz alanları (`wallSet`,
`wallJump`, `penaltyDive`…) + `open-football-adapter.containNet` + `SekmeVideo` yeniden kullanıldı.
**Gerekçe:** Kullanıcı talimatı (“üç bağımsız fizik motoru kurma”). Bir kurtarış animasyonu ya da
forma iyileştirmesi otomatik olarak üç stüdyoya yansır.

## D-003 · 2026-11-07 · claude · kabul — Ball3D yaklaşımı: aerodinamik model + nişan çözücü
**Karar:** `ball-aero.js` — Cd(v) sürükleme krizi (0,45→0,22), Magnus Cl(S)=S/(2,02S+0,42) (üst
sınır 0,34), knuckleball için düşük spinli yan kuvvet salınımı, havada spin sönümü τ≈9 sn,
240 Hz yarı-örtük Euler. Hedefe ulaşan fırlatma hızı sabit nokta iterasyonuyla çözülür.
**Gerekçe:** lukaszgrad/ball3d bir araştırma kod tabanıdır, oyun motoru değildir; gerekli olan
fiziksel modeldir (Goff & Carré 2009, Asai 2007). Çözücü sayesinde falso “boyanmış” değil
fizikseldir ve istenen hedefe gider.

## D-004 · 2026-11-07 · claude · kabul — Sonuç önce olasılık, sonra fiziksel arama
**Karar:** Serbest vuruşta istenen sonuç oyuncu ağırlıklarından çekilir; 90’a kadar aday vuruş
tam çarpışma simülasyonuyla denenir; eşleşme yoksa fiziksel sonuç kabul edilir.
**Gerekçe:** Video içeriği için dengeli skor dağılımı + top ışınlanmadan tutarlı fizik. Ölçüm:
%99,8 eşleşme. “Tanınmış serbest vuruşçu” etiketi kamuya açık itibardır, istatistik değildir
(UI notunda yazılıdır).

## D-005 · 2026-11-07 · claude · kabul — Mixamo animasyonları bu sürümde eklenmedi
**Karar:** Mixamo FBX dosyaları repoya konmadı.
**Gerekçe:** Mixamo indirimi Adobe hesabı gerektirir; Adobe şartları animasyonların oyun/proje
içinde kullanımına izin verir fakat ham dosyaların yeniden dağıtımına (açık repoda ham FBX)
izin vermez. Ajanların hesap açması mümkün değildir. Mevcut sistem CC0/Unlicense klipler
(GameplayFootball, KayKit, Quaternius, MPFB) kullanır. **Sonraki adım:** kullanıcı kendi Adobe
hesabından seçilmiş klipleri indirip `assets/characters/` altına “derlenmiş/retarget edilmiş”
biçimde (ham FBX değil) eklerse entegrasyon T-205 ile yapılır.

## D-006 · 2026-11-07 · claude · kabul — Stüdyo panoları marka-yalnız
**Karar:** `stadium-boards.js` `brandOnly` modunda lig adı/logosu çizmez; `scene.js` bunu
`penaltyStudio`, `freeKickStudio` veya `brandBoards` seçeneğinde açar.
**Gerekçe:** Kullanıcı talimatı: oyuncu düellolarında (ikonlar dahil) lig markası anlamsız ve
karışık; reklam alanı next90sim’in olmalı.

## D-007 · 2026-11-07 · claude · kabul — Savunma blok modeli (veriyle uyumlu biçim)
**Karar:** `collective-play.js` içinde arka hattın en yüksek çıkabileceği nokta pres yoğunluğuna
bağlı (`mix(27, 4, press)`); baskısız (>3,6 m) ve ileri koşan top taşıyıcıda hat 4,5 m’ye kadar
geri çekilir; yatay kayma 0,48·z (±11 m).
**Gerekçe:** Metrica/SkillCorner örnek takip verilerinde savunan takım uzunluğu ≈25–35 m,
genişliği ≈35–42 m ve “baskı yoksa hat düşer” davranışı tipiktir. Değişiklik mevcut
testlerde (18 maç, korunan goller) regresyon üretmedi.

## D-008 · 2026-11-07 · claude · kabul — Ortak hafıza yalnız repoda
**Karar:** `AGENTS.md` (ortak kurallar) + `CLAUDE.md` (Claude eki) + `docs/ai/*`. Codex
`AGENTS.md`’yi otomatik okur; Claude `CLAUDE.md` üzerinden aynı dosyaya yönlendirilir.
**Gerekçe:** İki ajan birbirinin sohbetini göremez; tek doğruluk kaynağı commit edilmiş dosyalardır.

## D-009 · 2026-11-07 · claude · kabul — Sevinçler prosedürel paket
**Karar:** 100 sevinç, 8 varış × 43 imza hareketin adlandırılmış birleşimleri olarak `celebration-pack.js` içinde
prosedürel eklem animasyonu; FIFA/EA varlıkları kullanılmaz (telif). **Gerekçe:** lisans temiz, dosya boyutu küçük
(~15 KB), mevcut iskelet ve tam vücut çalışma zamanıyla uyumlu; motion-capture gelirse aynı `style` adıyla değiştirilebilir.

## D-010 · 2026-11-07 · claude · kabul — Stüdyo grafikleri tek güvenli bantta
**Karar:** Serbest vuruş grafikleri penaltıdaki `Stage.overlayLayout` bandına taşındı. **Gerekçe:** kullanıcı: Reels/Shorts
üst ve alt bölgeleri platform arayüzü altında kalıyor; penaltı yerleşimi sahada doğrulanmış.

## D-011 · 2026-11-07 · claude · kabul — Millî baraj verisi ön hesaplanmış
**Karar:** 32 MB `concept/teams.js` yerine `national-walls.json` (≈630 KB, 16 ülke, 1980–2026). **Gerekçe:** serbest vuruş
sayfasının yükü; kaynak aynı, `tools/build-national-walls.cjs` ile yeniden üretilebilir.

## D-012 · 2026-11-07 · claude · kabul — V108 temizliğinde geri alınan dosyalar
**Karar:** `assets/characters/animations/*.json` (index.json, land.json dahil) ve `base_body.joints.json` geri getirildi.
**Gerekçe:** klasör toptan silinirken referans taramasında listelenmeyen iki dosya da gitmişti; çalışma anında kullanılmıyorlar
ama küçük ve `sources.json` tarafından belgeleniyorlar. Kural AGENTS.md §7’ye eklendi.

## D-013 · 2026-11-08 · claude · kabul — Frikikte yalnız baraj, kaleci, vurucu; küçük/büyük sevinç ayrımı
**Karar:** Kullanıcı isteğiyle kutudaki oyuncular ve hakem kaldırıldı (T-203 ikinci top oyunu bu yüzden kapatıldı).
Her gol için yerinde küçük sevinç, seri sonunda köşede büyük sevinç (penaltı ile aynı). 

## D-014 · 2026-11-08 · claude · kabul — Penaltı uçuşu aerodinamik, sonuç modeli sabit
**Karar:** `penalty-engine.js` görünen uçuşu `ball-aero.solve` ile hesaplar; hedef ve varış zamanı aynı kalır (testte
<0,1 mm). RNG akışı değişmedi; `presentation`/`variation` testleri aynı vuruş sayılarını verir.

## D-015 · 2026-11-08 · claude · kabul — Maç fiziğinde aerodinamik sürükleme
**Karar:** `football-physics.advance` havadaki sürüklemeyi `ball-aero.dragCoefficient` ile hesaplar (0,55 ölçekli).
**Gerekçe:** daha gerçekçi uzak şut yavaşlaması; `engine-test` (18 maç, 54 korunan gol) değişmeden geçti. Yayınlanmış
skorlar `forecast-physics` ile fiziksel olarak yeniden çözülür, değişmez.

## D-016 · 2026-11-08 · claude · kabul — Frikik taraftar bölünmesi uzun eksende
**Karar:** Frikik kamerası her turda farklı açıdan baktığı için bölünme penaltı kamera ışını yerine sahanın uzun ekseninde
(z=0) yapılır: kalenin arkasındaki tribün tam ortadan ikiye ayrılır.

## D-017 · 2026-11-08 · claude · kabul — Hava durumu GPU’da, zaman tabanlı, tek tercih
**Karar:** Yağış parçacıkları shader’da sunum zamanından hesaplanır; kamera çevresinde sarılan dünya-sabit hacim.
Tercih tek yerde (`Next90Weather.preference`) tutulur ve tüm sahneler okur. **Gerekçe:** MP4 kare kare çizilir;
CPU tabanlı parçacık durumu ileri/geri sarmada ve dışa aktarmada tutarsızlık üretirdi. Ek kütüphane yok (0 KB).

## D-018 · 2026-11-08 · claude · kabul — Ticari lisanslı varlıklar
**Bağlam:** Kullanıcı ticari lisanslıların da kullanılabileceğini söyledi (para kazanmayan test/video).
**Karar:** Ajanlar satın alma/hesap gerektiren varlıkları indiremez. Unity/Fab “Standard License” varlıkları yalnız Unreal/Unity
içinde kullanım ve ham dosyayı herkese açık dağıtmama şartı taşır; web sitesi ve GitHub reposu dağıtım sayılır. Bu yüzden repoya
konmaz. Kullanıcı kendi hesabıyla indirip lisansını onaylayarak verirse, `assets/private-licensed/` (gitignore) üzerinden
yerelde/sunucuda yüklenebilecek bir yol kurulur. Erişilebilen en iyi açık kaynaklar (Poly Haven, ambientCG CC0; three.js MIT)
kullanılmaya devam eder.

## D-019 · 2026-11-08 · claude · kabul — Dış kaynak yok, kendi geliştirmemiz
**Karar (kullanıcı):** Bundan sonra harici repo/varlık aranmaz ve eklenmez; grafik, animasyon ve fizik Claude Code ve Codex
tarafından projenin içinde geliştirilir. Mevcut lisanslı içerikler (three.js MIT, CC0 varlıklar, GameplayFootball klipleri)
yerinde kalır. Öncelik: görsel kalite (profesyonel yayın hissi), animasyon, oyuncu/kaleci donanımı, atmosfer.


## D-020 · 2026-11-10 · codex · kabul — Japon Kale varyantı ve video olay zamanı
**Karar:** Kullanıcının kaleci+saha oyunculu 2–6 taraf varyantı: elemede tur gol sayacı sıfırlanır, puanda gol +1/yenen −1. Ortak top fiziği ve ortak sahne aktörleri kullanılır. Araştırılan yerel oyunlarda kurallar değişiyor; bu sürüm resmî Japon futbolu kuralı olarak sunulmaz.
**Kaynak:** https://reisspor.com.tr/page/japon-saha (çoklu kale, gol yiyerek elenme); https://www.ekonomim.com/kose-yazisi/japon-kale-futbol-maci-ve-rekabet-analizi/691008 (herkes kendi kalesini korur). Tur sıfırlama ve kaleci+saha oyuncusu kullanıcının açık tercihidir. Harici kod/varlık eklenmedi.
**Video:** Kesitler bütün golleri korur; anlatım aynı video zamanına bağlıdır. SRT/TXT/kopyalama metin üretir, TTS üretmez. Eşitlikte ortak derece; eleme süresi aşılırsa tamamlanmamış sonuç.


## D-021 · 2026-11-10 · codex · kabul — Üçlü roller ve geometriye bağlı güvenli kamera
**Karar:** Takımlarda/özel üçlülerde kaleci–defans–hücum, mevcut ikililer korunur. Görsel saha ve fizik aynı `japon-layout.js` verisini kullanır; toplam alan kale sayısıyla artar, kale genişliğiyle ölçeklenir. Kullanıcı görsel geri bildirimi: ayrı daire ve uzak kamera yetersizdi.
**Yayın:** `japon-camera.js` kritik noktaları platform arayüzleri için ayrılan ortak aksiyon alanına perspektif olarak sığdırır. Geçmiş kamera durumuna bağlı yumuşatma kullanılmaz; export/seek aynı kareyi üretir. Kulüp adı kalede, isim oyuncuda. Efsaneler mevcut veri arşivinden türetildi; dış kaynak/medya indirilmedi.


## D-022 · 2026-11-10 · codex · kabul — Küçük Saha ayrımı ve referansa uygun yakın yayın
**Karar:** Kullanıcının son talebi D-020/D-021 kadrolarını değiştirir: iki kale süreli Küçük Saha 4v4 (GK+3), 3–6 kale Japon Kale (GK+2). Saha oyuncusu mevkiyle sınırlanmaz; yalnız GK gerçek kaleci. Eski ikili seçimi bu açık talep nedeniyle kaldırıldı; aynı sayfa/ortak altyapı korunur. İlk ev sahibi santrası talebi kullanıcı tarafından geri alındı: top merkezden düşer ve yarışılır.
**Görsel tercih:** Gönderilen eğik yakın çekim referansı tüm takım sayılarında geçerli. Çok takım nedeniyle otomatik üstten genel açıyı seçme. Kamera gerçek atağı izler, aynı tarafta kalır; önceden hesaplanan zaman tabanlı yumuşatma/zoom ve güvenli izdüşüm kullanır. Normal maçın ayrıntılı taraftar modeli, yalnız daha az kişi ve küçük birleşik tribün; ucuz farklı bir figür veya uzak büyük stadyum yok. Eşit taraftar/forma/gol tepkileri.
**Sonuç:** Ek fizik motoru veya harici varlık yok. `japon-crowd.js` ortak spectator yapıcısını kullanır ve kendi poz örneklerini/materiallerini yönetir; normal mod davranışı değişmez. Kullanıcının en son kamera/tribün düzeltmesi bu sürüme dahildir.


## D-023 · 2026-11-10 · codex · kabul — Süreli seri aksiyon ve ortak millî kapsam
**Oyun:** 2–6 takımda 30/45/60/75/90 saniye seçilir. İki takım küçük saha olarak kalır ve ortak normal maç sevinç planından tam takım tepkisi alır; 3–6 takımın varsayılanı süreli puan/seri aksiyondur, gol molası kısadır. Süreli maç bütünü kesintisiz oynar, ardından 5 sn sonuç gelir. İsteğe bağlı eleme seçilen sürede bitmezse tamamlanmamış gösterilir, sahte şampiyon veya geç gol yazılmaz. Normal API'nin süresiz eleme çağrılarında eski 900 sn güvenlik sınırı korunur. Geç dakikalardaki tempo ve öndeki rakibe yönelme oyun kararlarını etkiler, skor/kaleci becerisi zorla değiştirilmez. Her yeni hazırlama yeni kriptografik tohum alır; aynı skorun tekrar etmesi yasaklanmaz.
**Millî takımlar:** Kullanıcı belirsiz cümlesini açıkça “Eksik millî takım ve formaları tüm oyuna ekle” şeklinde netleştirdi. Katalogdaki 85 ülke için mevcut ESPN sağlayıcısından 2.224 oyuncu kadrosu alındı; `club-rosters-v75.json` içinde kulüpler korunarak ortak kayıtlar eklendi. İlk 11 simülasyon seçkisidir, resmî maç kadrosu değildir. `national-kit-profiles.js` mevcut millî renk/desenlerden türetilir, dört mevcut atlas korunur; sezon replikası iddiası veya yeni harici medya yok. Aynı kayıtlar normal maç, penaltı, FK, küçük saha/Japon Kale ve 85 güncel konsept takıma bağlanır. Tarihî arşiv dönemleri korunur.
**Görsel:** Taraftar sektörleri arasında güvenlik koridoru/duvar ve ortak normal güvenlik aktörü. Çim biçme şeritlerinin negatif derinlik ofseti beyaz boyayı örtüyordu; çizgiler ayrı boya katmanında tutarlı derinlik sırasına taşındı. Parlaklık/kontrast değişmedi.


## D-024 · 2026-11-10 · codex · kabul — Fiziksel arena mücadeleleri ve okunaklı yayın skoru
**Kullanıcı:** İki takımlıda yalnız takım/oyuncu grubu adı ve gol skoru, daha net süre. 2–6 tarafta çalım ve karşı savunma, kalecinin tutup dağıtması/geri pasla oyun kurması ve topun çevreden sekerek oyunda kalması. Küçük sahada ceza alanı ve gerçek faulden penaltı.
**Kaynak:** Kullanıcı açıkça GitHub araştırması/uygun kaynak alımı istedi; D-019'un önceki harici kaynak kısıtı bu istek kapsamında güncellendi. Mugen87/Yuka MIT, `10591304811222d6856020d5de129b39ef43b58d` sürümündeki InterposeBehavior/EvadeBehavior okunup küçük 2D tahmin uyarlaması yapıldı. Tam lisans/bağlantılar `assets/vendor/yuka/arena-steering-NOTICE.txt`, kayıt ASSET-LICENSES. Harici servis, bütün motor veya lisansı belirsiz futbol animasyon paketi eklenmedi.
**Oyun:** Dört prosedürel çalımın gövde/ayak/top taşıma yönü aynı olay zarfından; savunmacı gelecekteki taşıyıcı–kale hattını kapatıp topa dönük kayar. Topa önce ulaşma temiz mücadele, geç vücut teması gerçek mesafe/kapanma hızıyla faul adayıdır. Kazanma/sonuç önceden yazılmaz. İki takımda kutu içi penaltı, dışı serbest vuruş; oyuncular/top fiziksel yerleşir, gerçek atış sonucu geçerlidir. Çok takımda avantajla seri aksiyon sürer.
**Süre istisnası:** D-023'ün sabit süre kuralı yalnız son saniyedeki penaltıyı kullanmak için uzatılabilir; ek süre gerçek olayla kayıtlı, panel +süre gösterir ve anlatım bildirir. Genel 30/45/60/75/90 seçimi, gol molaları ve 5 sn sonuç korunur. Duvar/direk/kaleci sekmeleri ve tavanda yumuşak yansıma fizik adımına uygulanır; skor/gol düzeltmesi yapılmaz.
**Kaleci:** Gerçek erişilebilir topu tutar; yerden yuvarlama/elle atma veya ayak pasıyla en açık arkadaşına çıkar. Kendi takımının geri pası elle alınmaz, ayak kontrolü/ayak dağıtımıdır. Ortak keeper IK ve vuruş animasyonları korunur.


## D-025 · 2026-11-10 · codex · kabul — Seçici isimler, yan yayın ve gerçek taraftar finali
**Kullanıcı:** İsim kalabalığını kaldır: açılışta tüm isimler, sonra yalnız top sahibi veya kurtaran kaleci. Skor/logolar/atılan-yenilen daha net. Daha düzenli pas/çalım/şut, gol sonrası doğal top/file tepkisi, tüm sahayı yandan gösteren kamera, kazananın kendi taraftarıyla yakın kutlaması ve anlaşılır mevki menüsü.
**Yayın:** Ön izlemenin 3D çözünürlüğü 540p kalırken 2D skor/isim/arma katmanı doğrudan 1080×1920 çizilir; export yine standart 1080p60. Yatay maxWidth ile harf sıkıştırma kaldırıldı, gerçek genişlik ölçülür ve uzun metin üç noktayla kısaltılır. Çok takımlı destek satırı 14 → 20 px. `japon-broadcast.labelSlots`: ilk1,6 sn tüm aktifler, sonra tek sahip; gerçek kurtarış/tutuş/ayak kontrolünde kısa GK etiketi. Finalde isim yok. Yeni `side-full` yatay yan yayın bütün saha/kaleler/oyuncuları güvenli alana sığdırır ve varsayılandır; yakın aksiyon/saha kenarı/taktik açıları seçenek olarak korunur. Bu açık yeni kullanıcı isteği, D-022'nin otomatik genel açıdan kaçınma kuralını yalnız yeni seçilebilir varsayılan yan yayın/açılış kapsamı için günceller.
**Oyun:** Bir takımda bir baskıcı; sahipli oyunda 3–6 tarafta en yakın iki rakip baskıya girer, diğerleri alan tutar. Takım arkadaşları farklı genişlik/derinlikte pas desteği verir, pas alıcısı uçuşta hedef koşusunu tamamlar. Uygun mesafe/kanal ve rolle pas/şut; baskıda fırsat bulunca çalım, tamamlanmadan otomatik pasla kesilmez. Başarı/başarısızlık gerçek kontrol/mücadele olayından kaydedilir. Skor/sonuç zorlanmaz.
**File:** Ayrı fizik motoru yok. `japon-net.js`, yerel eğimli file ölçülerini normal maçın OpenFootball.containNet panel esnekliğine ve world-upgrade.netResponse cep/dalga tepkisine dönüştürür. Gol molasında da ball-aero adımları sürer, ilk gerçek file temasının zamanı/yer/hızı dalgayı tetikler. Son gol/maç sonu topu da hareket etmeye devam eder. Görsel aynı yerel düğümlere saf zaman örneklemesi uygular; geri sarma ve export aynıdır.
**Final:** Kullanıcı fiziksel koşu ve yakın taraftar kutlaması istediği için D-023/024'teki 5 sn sonuç, 12 sn sonuç/koşu/kutlamaya yükseltildi (`resultDuration`). Kazananlar aynı geometride kendi taraftar sektörünün yanına en çok4,5m/sn ile gider; paylaşılan `pack:wave`/`waveCrowd`, aynı taraftar modeli/tepkisi. Yakın final kameraya bilinçli kesme vardır. Beraberlik/eksik elemede sahte galip/kutlama yok; ortak birincilik korunur. 30/45/60/75/90 sn oyun süreleri ve geç penaltı istisnası aynıdır.
**Menü:** Forvet / Orta saha / Defans / Kaleci başlangıç görevleri açıkça yazılır; saha oyuncusu seçimi hâlâ serbesttir, yalnız GK gerçek kaleciyle sınırlıdır. Millî kadro/forma, normal maç motoru ve diğer stüdyoların davranışları korunur.


## D-026 · 2026-11-10 · codex · kabul — Futbol kararları, iç aksiyon ve kısa maç sonucu
**Yeni kullanıcı kararı:** Küçük saha AI/hareketleri hâlâ göze batıyor; kale dibine taşıma, gelişigüzel sekme ve kalecinin duvar topuna kör takibi düzeltilsin. İki taraflı saha dört dik köşe olsun. Aksiyon kamerası açılış dahil yakın/oyun içinde kalsın. Final kısa olsun; iki taraflı oyunda maç sonucu/skor/golcüler ve kazanan, Japon Kale'de kazanan takım/oyuncular açık yazılsın. Bu açık istek D-025'in 12 sn taraftara yürüyüşü ve varsayılan tam yan yayını günceller.
**Karar katmanı:** Özgün `japon-tactics.js`: atış kanalına taşıma, açık pas/alan/mesafe değerlendirmesi, hareketli alıcıya yerden pas ve uçuşta takım şeklinin korunması, fiziksel duvar temaslı bank pası, hazırlık/plant/vuruş ve bir sonraki aksiyona bağlı kısa niyet. Defansın baskıcı seçimi kısa süre kararlı, diğerleri ayrı hatları korur. Ayak-top mesafesi uygunsa vuruş yapılır; bütün sonuçlar ortak ball-aero/gerçek temasla oluşur.
**Kaleci:** Açı/mesafeye göre kale koruma; 0,16 sn gecikmiş gözlemden aynı top integratörü ve duvarlarla kısa yörünge tahmini. Gelecekteki skor/şut sonucuna erişmez. Tehlike/geri pas/yerine dönüş ayrılır; kurtarış/tutuş yine fiziksel erişim şartlı. İtiş sonrası toparlanma, ayağı/eli uygun kurtarış ve kesin sıfıra dönen dalış zarfı. Kendi tuttuğu topun peşinden kale içinde yürümez.
**Hareket/fizik:** İvme/fren/yön değiştirme sınırları ve filtreli hareket hedefleri, mesafeden akıcı koşu. Sürekli tam slide tackle yerine ayakta müdahale. Vuruş öncesi ayak hazırlığı ve gerçek alım zamanında kontrol pozu; sahip kaybedilince eski hazırlık iptal edilir. Dribbling küçük gerçek temas darbeleri ve serbest fizik arasında akar. `ball-aero.step`te arena'ya özgü `continuousGround` bayrağı, tam yarıçapta duran topun yuvarlanma direncini her adımda uygular; diğer modların varsayılanı değişmez.
**Geometri/yayın:** İki takımda 28×18 m dört köşeli dikdörtgen (boyut ölçeği korunur); 3–6 çokgen değişmez. Yeni varsayılan yakın broadcast; tam yan/taktik seçenekleri durur. Açılışta zoom-out yok, görünür oyuncu etiketlerine ek güvenli bantta bütün başlangıç kadrosu. Kale top yaklaşınca kadraja girer. Gol sonrası merkeze top bırakma bilinçli kamera kesmesidir; izleme/zoom zarfı bu sınırı aşmaz. Böylece santrayı göstermek için bütün önceki aksiyon uzaktan izlenmez. Top örneklemesi de bu gerçek reseti ara konumlardan uçurarak enterpole etmez.
**Sonuç:** 4,5 sn kısa sonuç/yakın kutlama; uzun taraftar turu kaldırıldı. Küçük saha: MAÇ SONU, gerçek kazanan/beraberlik, iki tarafın gol skoru ve golcüler. Çok taraf: yalnız kazanan takım/oyuncu grubu ve puanı; ortak birincilik/eksik eleme dürüst gösterilir. Kazananlar yakınlarında kısa toplanır, oyuncu ışınlanmaz. Seçilen oyun süresi ve geç penaltı istisnası korunur.
**Referans:** FIFA Training Centre ve The FA'nın pas desteği/kaleci pozisyon ilkeleri okundu (`docs/ai/research/ARENA-FOOTBALL-V165.md`). Harici klip/kod/medya alınmadı; maç videosuyla model eğitildiği iddia edilmez.


## D-027 · 2026-11-10 · codex · kabul — Orta mesafe yayın, anlaşılır seçim ve ilişkili arena hareketi
**Kullanıcı kararı:** V165 kamerası aşırı yakın. Top/atak, pas seçenekleri ve saha anlaşılır olsun; dışarıdaki boşluklar baskın olmasın. Sabit yan seçenek, orta çizgideki basın tribününden karşıya bakan yayın olsun. Oyuncu ilişkileri/kaleci daha doğal, file top baskısına göre gerilip bıraksın. Menüde kaynak ve oyuncu seçimleri anlaşılır ayrılsın. Bu yeni karar D-026'nın çok yakın kadraj tercihini günceller; kısa sonuç ve gerçek sonuç politikası korunur.
**Kamera:** En az yaklaşık10×7m saha bağlamı ve7m içindeki ilgili oyuncular, hedef kaleye7m'de direk/file dahil. Hedef sahanın içine sınırlanır; yumuşak takip/zoom ve santra kesitleri korunur. `side-full` sabit noktalar/merkez/zoom kullanır; oyuncu veya top konumu kamerayı oynatmaz. Portre tam saha seçeneği, dikdörtgenin gerçek oranından dolayı aksiyona göre daha geniştir; bütün oyuncuları bir yakın plana sıkıştırma iddiası yok. Kritik noktalar Reels/Shorts güvenli bölgesindedir.
**Oyun:** Hücumda ayrı derinlik/genişlik pas hatları ve pas sonrası devam koşusu, top karşılamada ilk dokunuşla hız alma. İleri güvenli alıcı varken anlamsız geriye dönüş döngüsüne girmez. Rakipte, pas uçuşunda da savunma şekli; birinci baskıcı topa çıkar, diğerleri tehlikeli koşucuları kale tarafından örter. Yaklaşan oyuncular göreli hızdan çarpışmayı öngörür; kalan küçük fiziksel örtüşme ivme/hızla çözülür. Çok takımda her oyuncu aynı serbest topa koşmaz. Bütün sonuçlar gerçek temasla; gol/puan/direk/kurtarış zorlanmaz.
**Kaleci/animasyon:** Hareket yönüne dönüp aynı adımda topa tekrar dönme kaldırılır; hedefte küçük ölü bölge ve kontrollü yan adım/plant. Kurtarış sonrası toparlanırken koşmaz. Ortak keeperContactTime gerçek arena temas zamanını kabul eder, reach hedefi parry sonrası uzaklaşan top yerine gerçek temas noktasıdır; kısa el uzantısı sonra biter. `arenaKeeper` ortak adım ve hazır duruşu etkinleştirir. Eski normal maç template pozları arena durumuna taşınmaz. Drop snapshot'ından sonra aynı adımın tekrar entegre edilmesi giderilir.
**File:** Yeni bağımsız fizik yok. Mevcut OpenFootball panel fonksiyonunda `netElastic` opt-in yay/sönüm, gerçek topu karşılayıp geri bırakır; varsayılan yol diğer modlarda aynıdır. Mevcut world netResponse dalgası, gerçek top yüzeyinin arka/yan/tavan netinde yüklediği yerel cep ile birleştirilir; ağız ve yer bağları sabit. Geri sarma aynı fizik/frame örneğini kullanır. Harici kod/medya eklenmedi.
**Menü:** Takım kimliği/başlangıç kadrosu → rol kartları (“Nereden seçilecek?” / “Kim oynayacak?”) → bağımsız forma. Mevcut takım, ikon, millî takım ve GK kaynakları korunur; saha rolleri seçim kısıtı değildir. TR/EN etiketler ve erişilebilir role özgü select isimleri vardır.

**Regresyon dürüstlüğü:** Yeni şut/koşu kararları eski tohumlarda aynı olay sayılarını üretmez. 25 küçük-saha fixture'ında8 gerçek kurtarış,65pas,56gol oluştu; “mutlaka11 kurtarış” kotası yerine her parry'nin gerçek top temas noktası/erişimi ve her catch'in gerçek GK sahipliği doğrulanır. 45duel fixture'ında kutu penaltısı oluşmadı: penaltı kuralı gerçek geç vücut teması + ceza alanı/nokta/uzatma sınır senaryosuyla, bütün fiilî faul/serbest vuruşlar da uçtan uca doğrulanır. Ürün davranışı test kotasını doldurmak için değiştirilmez.


## D-028 · 2026-11-11 · codex · kabul — 5v5, yasal santra, bağlı savunma ve taraftar/madalya finali
Kullanıcının yeni isteği D-027'nin4v4ve yerinde final kurallarını değiştirir. İki takım kaleci+iki serbest defans+orta saha+forvet (2–1–1), aynı28×18m saha. Diğer3–6takım üçlüdür. Açılış ortak top; sonra küçük sahada yiyenin forvetinden gerçek pas santrası, Japon Kale’de ortak drop. Oyuncular yerlerine yürür/koşar; süreye göre sonucu bitirmek için ışınlanmaz.
Baskı/örtü/adam takibi ve rol bağlantısı; farklı taşıma koridorları, geri dönüş/verkaç, gerçek gelen topa ilk vuruş ve kafa. Plase/sert/alçak/yüksek/aşırtma/orta profilleri, açık alan ve GK konumundan seçilir. Tutuş/parry yalnız ulaşılabilir temasla ve alan içinde; alan dışı/geri pas alçak topları ayakla. `keeperContact` aynı yasayı motorda ve testte kullanır. Gol veya olay kotası yok.
Galipler kendi taraftar sektörüne fiziksel gider,4,5–9sn koşu/kısa kutlama. Japon Kale’ye ardından1,8sn altın/gümüş/bronz ve4–6tam tablo; ortak sıra dürüstçe korunur, eksik elemede madalya yok. Küçük saha maç sonucu/golcüler aynı. Kullanıcı madalyaları açıkça tekrar istediği için önceki yalnız-kazanan tablosu değiştirildi.
Basın kamerası alçak orta stadyum açısıdır. İki kaleyi tümüyle ve oyuncuları büyük görmek portreye göre yatayda daha uygundur; kullanıcıya seçenek soruldu, çalışma sürerken yanıt gelmeyince dikey korunarak ayrıca yatay1920×1080 eklendi. Basın seçimi elle biçim seçilmediyse yatayı açar; elle dikey seçimi korunur. Aksiyon/diğer tercihler ve Reels güvenli alanı sürer. Araç video biçimini kullanır, anamorfik görüntü/oyuncu esnetmesi yok. Near/far hassasiyeti, zemin/çim depth sırası ve arka planla uzak görüntüde siyah çizgili çakışmalar/hard zemin sınırı giderilir.
FIFA pas desteği, baskı–örtü, pivot ve kaleci alan kapatma ilkeleri okundu (`research/FUTSAL-FIVE-V167.md`). Harici video/kod/varlık alınmadı, modelin maç videosuyla eğitildiği iddia edilmez. Ürün kuralları resmî tam futsal kural seti olarak sunulmaz.

## D-029 · 2026-11-11 · codex · kabul — FK kalecisinde sınırlı itiş ve vuruş çeşitleri
Kullanıcı bar üstüne gerçek dışı sıçrama ve tekdüze ayak vuruşları bildirdi. Eski `(hedefY-.5)*.8` yüksekliği ortak dalış kaldırmasına ekleniyordu; artık9,81m/s² balistik yükseklik, en çok0,38m itiş ve16m/s² sınırlı yanal hızlanma vardır. Aynı keeperTravel fiziksel erişim elipsinde ve görünür konumda kullanılır. Gerçek temas noktası/zamanı; tutuşta gerçek GK sahipliği ve el teması. `keeperGrounded` yalnız bu pozlarda zemine gömülmeyi düzeltir; diğer modların varsayılanı aynı.
Gerçek spin/nişanlı alçak falso profili eklendi. İç/dış/üst ayak, baraj altı, knuckle/topspin/sert vuruşlar farklı ayak/gövde pozları taşır; dış ayak artık iç ayak etiketi/pozu değildir. Eski fiziksel aday arama ve “bulunamazsa gerçek sonuç kazanır” korunur.

## D-030 · 2026-11-11 · codex · kabul — Penaltı/FK HD arma/isim/skor
Kullanıcı arena netliğini diğer iki stüdyoda istedi. 2D canvas gerçek1080p, adaptif WebGL ön izleme çözünürlüğü ve telefon bellek/kalite koruması aynı. Arma56, ana ad38, skor55px mantıksal boyutta; bandın aynı güvenli ölçeği uygulanır. Ölçülmüş yazı/punto/üç nokta, yatay harf sıkıştırma yok. Sonuç/menü/forma seçimi ve ortak1080p60 MP4 yolu korunur.

## D-031 · 2026-11-11 · claude · kabul — Arena mekânı ve top sürme/düello modeli (V168)
Kullanıcı tüm modlarda “gerçekten futbol oynanıyor” hissi ve stadyum atmosferi istedi. Arena mekânı `japon-venue.js` içinde yalnız görseldir (fizik/sonuç yok, video zamanıyla deterministik); üst tribün bölümleri ve direkler kamera ile saha arasına girerse gizlenir (kesit görünüm), Reels güvenli alanı ve kamera sözleşmeleri değişmedi. Top sürme dokunuşu artık oyuncunun fiilen yöneldiği yöne ve gerçek hız bileşenine göredir; eski “gövde yönüne it” modeli dönüşlerde topu oyuncudan kaçırıyordu (ölçüm: maç başına 4,8 kendi kendine kayıp). Çalım düellosu tohumlu bir okuma kararıdır ve yalnız hareketi etkiler (patlama/gecikme); top sahipliği yine fiziksel temasla değişir, gol/sonuç zorlanmaz. Kaleci derinlik üst sınırı (3,7 m, `arena-football` testi) korunur. Penaltı/FK yeni stilleri mevcut sonuç-önce/fiziksel-arama mimarisinin içindedir; tohum başına eski sonuçların korunması hedeflenmedi.

## D-032 · 2026-11-11 · claude · kabul — Basın kamerası iki seçenek; parlaklık yerine netlik (V169)
Kullanıcı basın kamerasının daha yakın olmasını, yine kaleleri ve oynanan alanı göstermesini istedi. Tüm sahayı sabit kadrajda tutarken oyuncu boyu geometrik olarak sınırlıdır (1080p yatayda ~66 px); bu yüzden D-027'nin sabit `side-full` seçeneği korunup yalnız sıkılaştırıldı ve yanına fazı izleyen `press-follow` eklendi. `side-full` hâlâ top/oyuncuya göre hareket etmez (arena-balance testi). Kullanıcı ayrıca “bir yerin parlaması kalite değildir” dedi: bloom yalnız gerçek ışık kaynaklarında kalacak şekilde kısıldı, meşale/duman/konfeti ve beyaz çizgi/LED tonları düşürüldü. Bu değerleri “daha canlı” görünsün diye geri yükseltmeyin; kalite artışı çözünürlük/doku/gölge üzerinden yapılır.

## D-033 · 2026-11-13 UTC · codex · kabul — Mevcut web görüntüsünde ortak futbol zekâsı
Kullanıcının web isteği doğrultusunda League-Soccer AI yaklaşımını hafif, özgün UMD JavaScript katmanında uyarladık. C++ çalıştırıcı, yeni görsel motor veya varlık eklenmedi. Yetişme süresi/pas koridoru/destek/markaj/pres ortak; her mod kendi fizik ve kurallarını korur. Normal maç hedef skor sözleşmesi değişmez. Penaltıda kaleci istenen sonucu okuyamaz; vuruş adayı gerçek top/erişim sonucuna yenilir. Kaleci temasından sonra top aynı ball-aero yoluyla devam eder. FK'de toplam erişimi gövde yolculuğuyla iki kez sayma yok. Yeni fizikten sonra eski seri uzunluğu/sonuç oranını korumak için kota veya beceri bastırma uygulanmaz. Lisans ve ölçüm yöntemi araştırma raporunda.

## D-034 · 2026-11-13 UTC · codex · kabul — Eleme sahası kalan takım sayısına dönüşür
Kullanıcı kalenin kaybolup büyük sahanın aynı kalmasını istemiyor. Elemede gol molası sonrası ortak drop'ta kalan en az iki takım için `Layout.create(remaining)` geometrisine geçilir. Fizik ve görünür saha aynı kaydı kullanır. Bu açık tur kesmesinde oyuncular yeni kale yerleşimine göre yeniden yerleştirilir; oyun sırasında saha sınırı değiştirilmez. Mevcut oyuncu/forma kimliği ve üçerli kadro korunur; iki takımlı final5v5 moduna dönmez. Kazananla tek kale sahası yaratılmaz. Puan modu ve bağımsız5v5 aynı kalır. Geçiş/geri sarma, kamera ve yerel kaynak temizliği birlikte test edilir.

## D-035 · 2026-11-13 UTC · codex · kabul — Ortak temas ve tek kaleci yükselmesi
Alım/vuruş noktası engine gözleminden dondurulur; pozu topun peşinden uzatarak veya root'u oynatarak temas üretilmez. Aktif ayak ve destek ayağı aynı seçim kullanır. Grounded GK'de eski prosedürel arc + tipOver arc + klip root'u yerine tek sınırlı itiş ve sınırlı gövde düzeltmesi. Gerçek erişilemeyen nokta raporlanır; top/sonuç bu yüzden değiştirilmez. Authored normal sekanslarda nokta yoksa eski yol korunur.

## D-036 · 2026-11-13 UTC · codex · kabul — Gözlenen pasla takım koşusu ve kimlikten sentetik karakter
Verkaç/üçüncü oyuncu gerçek son pas ve sahiplikle açılır, takım desteği ayrı açılara atanır. Çok taraflı arenada topa katılmayan uzaktaki takım kendi sektörünü korur; bütün takımlar aynı taşıyıcıya yığılmaz. Alıcı yavaşlayan topa erişimini tahmin eder. Dört koçluk profili sentetiktir, `verified:false`; isim/ID korunur, sadece renk objesi stil kimliğini değiştiremez. Açık taktik öncelikli; skor/galip/uzun seri kotası yok. League-Soccer yaklaşımı genişletilir, FM özel kodu alınmaz.

## D-038 · 2026-11-13 UTC · codex · kabul — AAC yoksa yerel yazılım kodlayıcısı, sessiz başarı yok
MediaRecorder audio/mp4 desteği AAC garantisi değildir. Native AAC veya açık native AAC-recorder desteği yoksa yerel @mediabunny/aac-encoder1.65.2paketi tembel yüklenir. WebCodecs video ve bağımsız software video aynı AAC kaynağını kullanır. Ses istendiğinde mux sonunda AAC izi ve tam süre doğrulanır; kayıt/kodlama hatası sessiz MP4'e dönüştürülmez. Dış servise medya yüklenmez;1,1MBayrı LGPL/MPL vendor paketi kaynak/rebuild/lisanslarıyla korunur. Native AAC cihazı bu paketi indirmez.


## D-039 · 2026-11-13 UTC · codex · kabul — Acil hafif çizimde gölge bütçesi
Mevcut `SEKME_LITE_RENDER` bellek/uyumluluk yolunda `lite=true` yanında gölgeler kapatılır, shadowSize512 ve tufts0 olur. Önceden high profilinin2048/4096gölge bütçesi hafif yola taşınıyordu; yazılım GPU'da tam video testi ağırlaşıyordu. Normal high profil gölgeleri değişmez. Video çözünürlüğü1080p/60FPS kalır; gerçek maç süresi/kareleri, saha, oyuncu, forma ve fizik değiştirilmez. Yazılımsal GPU hızını fiziksel cihaz performansı diye raporlama.

## D-040 · 2026-11-13 UTC · codex · kabul — Doğal karar ve gerçek süre
Kullanıcının yeni talimatıyla oyuncu kararları yalnız en yüksek puanlı seçenekten seçilmez; önce fiziksel/taktiksel uygunluk, sonra karakter/maç durumundan ağırlıklı seçim yapılır. Karar, teknik uygulama ve kaleci rastlantısı bağımsız seed akışlarıdır. Bilinmeyen mental özellikler etiketli sentetik öncüllerdir. Gerçekçi hata kotası veya istenen skor için top/oyuncu ışınlama yok.

D-004'ün istenen sonuca göre aday arama yolu programatik eski P/FKAPI uyumluluğu için kalır; yeni stüdyo UI doğal karar bayrağıyla doğrudan fiziksel vuruş üretir ve önceki skor farklı olsun diye tekrar örneklemez. Normal analizli özet korunur; ayrı kompakt serbest11v11 hedef skoru kullanmaz. Bu henüz tam90dakika değildir.

T-303, eski video süresi varsayımını değiştirir: gol→gerçek yeniden başlatma arasında maç saati durur, fizik/video çalışır. Golcü kartı yalnız gerçek aktör/portre/takım kimliğidir. Özet kesilirse anlatım/SRT dahil tüm zaman çizelgesi dönüşür. Yerel testler fiziksel Windows/GPUkanıtı sayılmaz.

## D-041 · 2026-11-13 UTC · codex · kabul — Eleme kazananı ve gerçek kontrol
Kullanıcı60/90sn çok kaleli elemede mutlaka sahada kazanan istedi. Seçili süre normal süredir;60sn ve üzeri tercihlerde sonuç yoksa tek golle eleme uzatmasına geçilir, tur sayaçları sıfırlanır. Gerçek gol/eleme beklenir; skor veya galip uydurulmaz. 30/45sn kısa eleme ile puan/5v5 süre/beraberlik aynı kalır. Video gerçek uzatmayı gösterir. Beklenmedik fiziksel kilit bütçede çözülemezse kontrollü hata üretmek sahte şampiyondan önceliklidir.

Seed1015 sorunu, kalecinin kendi taşıyıcısına çıkması ve topa dokunamayan taşıyıcının sahte sahipliğiydi. Kaleci yalnız serbest topa alım yapar; yakın takım arkadaşı kaçınması taşıyıcıyı toptan kovmaz. Durmuş topa uzun süre dokunamayan oyuncu kontrolü kaybeder; son alım/dokunuş zamanı birlikte değerlendirilir. Bu hata golleri zorlayarak çözülmedi.

Kullanıcının ek talimatıyla yayın mod/tur açıklamaları ve uzun stüdyo bilgi notları kaldırılır. Anlamlı kontrol seçenekleri, skor/süre/kimlik/gerçek hata ve sonuçlar korunur. Fiziksel ve taktiksel çeşitlilik, mantıksız açık kale adaylarını elemekle birlikte sürer.

## D-042 · 2026-11-14 · codex · değişti — Seçilen oyun süresinde eleme, WIP ayrımı
Kullanıcı D-041'in normal süre sonrası tek golle uzatma çözümünü açıkça reddetti. Yeni hedef:60/75/90oyun saniyesi, seçilen gol limiti korunarak tek gerçek kazanan. Gol–restart molaları sayılmaz. Fiziksel senaryo üretme/doğrulama kullanılabilir; sahte gol, sonradan zorlanan sonuç, gizli süre/limit değişimi olmaz. Taslak `agent/codex/web-football-v177` @f3aa2a4henüz bu hedefi sağlamıyor;5–6takım/60s/limit2 başarısız. V177'ye alınmadı. V176'nın yayındaki davranışı bu düzeltme tamamlandı sayılmaz; T-312açık. Diğer yeni penaltı/kaleci/değişiklik taslakları da aynı dalda test bekliyor.

## D-043 · 2026-11-14 · codex · kabul — Touchline'da bütün canlı kaleler HUD üstünde
Touchline ekseni(1,.72,.35)korunur. Yalnız yakın hedef kaleyi sığdıran eski model yerine mevcut saha geometrisindeki bütün kalelerin ağız/arka ağ/taban/üst köşeleri izleme zarfına girer. Kamera hareketi ve zoom mevcut yumuşatma/seed bağımsız kayıt yolunu paylaşır. Dikey aksiyon64–884/295–1220ve HUD30–909/1296–1518; yatay70–1850/55–795ve HUD830–1052 korunur. Sonuç ekranı mevcut kısa yakın plandır. Fiziğe/kadroya/veri hattına müdahale yok.

## D-044 · 2026-11-14 · codex · kabul — Doğal yüksek aksiyon davranış önceliğidir
T-314ve kullanıcının son düzeltmesi:amaç kale önüne yığılma değil, farklı bölgelerden daha sık hücum/şut denemesidir. Arena teamStyleüstüne sınırlıtempo/doğrudanlık/karar sıklığı; destek koşusu; açık koridorda şut ve dikine/ara pasın bağlama uygun tercih olasılığı. Saha ölçeğine göre16–23mşut denemesi mümkün; teknik güç, açı, baskı/risk ve hazırlık kuralları korunur. Sonucu üreten fizik/kaleci becerisi değiştirilmez;0–0yasaklanmaz, direk/şut/gol sayacı kota olmaz. APIactionIntensity0A/Biçin eski niyet ağırlıklarını kullanır; varsayılan1. Normal11v11/analiz bu arena bayrağını kullanmaz. Yakın taşıyıcının 3.3mşut kanalına geri çekilmesi, goalplaneönünde ilerleme hedefiyle düzeltildi; skor zorlanmaz.


## D-045 · 2026-11-14 · codex · kabul — Penaltı sonucu gerçek çizgi geçişinden gelir
T-312'nin doğrulanan sonucu: planlanan uçuş süresi gol kararının son tarihi değildir. Fiziksel uçuş/direk devamı ve adım içindeki tam-top çizgi geçişi gerçek sonucu belirler; geçiş kanıtı kaydedilir. Kaleci sektirmesinin devamı da fiziksel kalır. Eski kaynakta yeniden üretilen 39 çelişki yeni 1.084 doğal vuruşta yoktur. Sonuç etiketi ile topu sonradan uydurma; el/ayak animasyonu bu alt işten ayrı açık konudur.


## D-046 · 2026-11-14 · codex · kabul — Web Turnuva Stüdyosu ve iki video oranı
T-316:8takım/7maç tek maç kupa,4takım/6maç/3hafta tek devre lig. Kullanıcı5v5ve11v11seçer, mevcut kadrolardan5ve11kişiyi elle seçer. 11v11mevcutConceptanaliz güç öncülleri ve tahmin skorunu kullanır; yeni resmî veri/gerçek ölçüm iddiası yok.32MBtarihîarşiv yüklenmez; mevcut4MBkadrolar ve katalog yeterlidir.5v5gerçekArena skorudur; kupa beraberliğinde seçilen5/11kişinin fiziksel ortak Penaltı Stüdyosu (küçük saha için yeni6m fizik iddiası yok); uzatma yerine doğrudan penaltı bu stüdyonun açık kuralıdır.
Lig sıralaması açıkça FIFA2022grup sırasıdır (her FIFA turnuvasının evrensel kuralı değildir):puan/genelaveraj/atılan gol/eşitlerarasıpuan/averaj/gol/disiplin/kayıtlıkura. Kaynak:https://www.fifa.com/en/articles/world-cup-qatar-2022-group-c-guide-teams-fixtures-regulations . Çoklu eşitlikte ilkgenel eşitgrubun minitablosu kullanılır. Disiplin kişi/maç başına yalnız enyüksek ceza:1/3/4/5. Sonkura seedlidir; ara tabloda görünüm sırası şampiyon ilanı değildir.
Tekhazırlanmış sonuç kümesi16:9ve9:16için yeniden render edilir; oran değişimi yeni turnuva üretmez. Bir canlıScene ve birmaçcache ile bellek sınırlandırılır. Ortakvideo-core.prepareFrame asenkron sahne yüklemesini kodlanan videodan ayırır; sabit60fpszamanları ve sesaynı globalchapterçizgisini kullanır.11v11özet uzunluğu korunur;5v5molaları,penaltılar ve grafik/seremoniler toplamı uzatır; garanti7/8dakika yok.
Kapak gerçekilkmaçrenderı+gerçekarmalar+canvas tipografisidir; yeni AIgörseli/uydurma yüz/arma yok. AyrıPNGve ilkvideochapteraynıkapak. Herpozisyondan tamçözünürlüklüPNG, maç/hafta/tur sonu kısa ekranlar, gerçekşampiyona boyunmadalyası ve elden kaldırılan özgünprosedürelkupa. Sonuçlar/gelecek katılımcılar önceden açılmaz.

D-046 ek kullanıcı düzeltmesi: marka her yerde tam **Next90Sim**. Sayı/oyuncu formatını sembol üstüne yazma. Fikstürde tam ad, maç sonrası tablo/ağaç ve ayrıca hafta/tur özeti. Madalya ve şampiyon kupa bölümleri ayrı; kupa finalinde ikinci takım yalnız madalya bölümünde. Lig madalyasında gerçek1./2.; sonra ayrı şampiyon sahası/büyükstadı ve tümtribün onun taraftarı. Kupa tribünleri50/50kalır.


## D-047 · 2026-11-14 · codex · kabul — Turnuvada yalnız aksiyon ismi
T-318 kullanıcı son netleştirmesi: bütün futbolcuların kafasında sürekli isim istenmiyor. Kupa/lig5v5/11v11tümkameralarda yalnız gerçek aksiyon aktörü. Normalde ortakPlayerLabel.select; gerçeksave/ball_securedkimliği, kayıtlıpasalıcısı; arenada mevcutlabelSlots, girişte toplu isim istisnası kapalı. Seremoni/araekran/tekrarda ad duvarı yok; enyakınoyuncu tahmini yok. Sonkameramatrisinden gerçekheadworldposition projeksiyonu, HUD/platfom güvenli alanı. Önizleme veMP4 aynıdraw.
Orkun272700kimlik/yüzprofili zaten vardı; Beşiktaş1895seçimkadrosunda yoktu. ResmîBJKprofilinde10numara/ortasaha/175cmdoğrulandı:https://bjk.com.tr/tr/oyuncu/4997/orkun-kokcu.html . Mevcutprofil ve CMrolüyle oyuncuhavuzuna hedefli ek; eskiXI değiştirilmedi, resmîgüncelilk11/fitness/rating uydurulmadı. Oyuncu bazında membershipsource; tabanrosterasOf tümkadrolar yenilenmiş gibi güncellenmedi. Altıclientrosterfetch?v180; kanonikJSONdosyası aynı. Tarihîsezonları güncel transferle yenidenyazma.

## V181 · 2026-11-14 · Codex · kabul — Seri metaverisi, rank ve temas izi
Sezon geçmişi manuel metaveridir; simülasyon seed/kararlarını değiştirmez. Final artışı saf fonksiyondur. Avrupa kupası işaretleri ligde rank bazlı görseldir, otomatik katılım simülasyonu değildir. Yayın stilleri mevcut Broadcast modülünden alınır, ikinci scoreboard motoru yazılmaz. Stüdyo kar/yağmur izi callback ile sabit60Hz yeniden üretilir; kamera/FPS etkisi yok. İzler gait/kinematikten türetilen görsel tepkidir, ağır akışkan/kar fiziği veya topa sonuç müdahalesi değildir.

## V182 · 2026-11-14 · Codex · kabul — temas dışındaki zemin aynı; HD logo doğrudan kaynaktan
Beyaz overlay Mesh kullanılmaz. Siyah temas maskesi eski zemini aynen bırakır; yalnız temas yerlerinde orijinal materyal özellikleri kar görünümünden çıkarılır. Shader uniform nesneleri sabittir, hava değişiminde texture değeri yenilenir. Avrupa logoları mevcut1500pxkaynaklardan alfa boşluğu kırpılarak doğrudan çizilir; düşük çözünürlüklü yeni görsel dosyası veya thumbnail üretilmez.

## V183 · 2026-11-14 · Codex · kabul — iOS dosyası GPU ile RAMde yarışmasın
Safari async OPFS yazıcısı yoksa Worker SyncAccessHandle kullanılır; disk yokken sınırsız parçalı RAM çıktı yasaktır. Video kareleri tamamlandıktan sonra sahne bırakılır, mux/decode sonra yapılır. Bütün modlar aynı same-origin parça aktarım/HTTP dosya yoluna geçer. Doğrulanmış son dosyanın pending metadata/upload yetkisi yalnız aynı sekmenin sessionStorage alanında tutulur; public hazır link geçmişinde token yoktur. Bu tasarım yeniden yüklemeden sonra dosya aktarımını sürdürür; yarım bir simülasyon renderını sürdürmez.

## D-048 · 2026-11-15 · V184 — kapak kimliği ve güvenli geri pas birer davranış sözleşmesidir
- Kullanıcının son isteği: seçilen şablonun gerçek adı/logosu kapakta; sayıya bağlı kısa başlık; 11v11 turnuvada normal üst yayın. Lig Avrupa bandı logoları gösterir; son kullanıcı isteğiyle kapak/açılış sıra yazısı varsayılan kapalıdır, Evet seçilirse yapılandırılmış sıra metadata'sı eklenir; kupa aynı sıraya yerleşme davranışı varmış gibi sunulmaz. Şablonsuz Next90Sim ve özel turnuva adı girdisi korunur.
- Küçük sahada kaleci pas alırken direklerin dışında alan açabilir; savunmadayken kale merkezine döner. Eski her karede direkler arasında kalma testi bu yeni futbol davranışıyla çelişiyordu. Yerine pas desteğinde kendi alanı sınırları, diğer durumlarda eski dar koruma sınırı ve3sn dönüş penceresi test edilir. Kalecinin gözlenen topu karşılaması, geçerli ayağıyla geri pas alması ve ulaşılabilir seçenek filtresi ortak fizik üzerinden işler. Gol kaydı/ownGoal koşulu değiştirilmez.
- Gerçek iPhone/tam uzun video T-325/T-317 açık kalır. Kaynak main güncellemesi Hostinger dağıtımı değildir.

## D-049 · 2026-11-15 · V185 — kamera tek kaynaktır, kutlama gerçek kadrodan gelir
Normal11v11 Scene.update kamerası yeniden arena fit yapılmadan korunur. Seremoni aynı stadyum iç sınırını kullanır; gizli top hedef değildir. Lig tek şampiyon taraftarı, kupa50/50; mevcut benç/koç ve iki genel teknik görevli gerçek oyuncu kimliği uydurulmadan kutlamaya katılır. Animasyon kök görünürlüğü instanced forma/ayakkabıya aktarılır. Sezon kapak metni ayrı varsayılan kapalı seçenektir. Fizik/skor değişmez. V185 mobil hazırlama reseti çözümü değildir.

## D-050 · 2026-11-15 · V186 — çıktı küçültmek yerine bellek ömrünü sınırla
İndirmenin OPFS/HTTP olması render belleğini sınırlandırmaz. iOS için kodlayıcı2snGOP aralarında kapatılır; yeni kaynak açmadan önce paketler boşaltılır. Globaltimestamp ve aynı mux/audio korunur; fizik/analiz tekrar üretilmez. 1080p60ölçü düşürülmez. MobileExport yalnız GPUayrıntısı ve forma doku churn’ünü azaltır, tribün doluluğu ve HDlogolar değişmez. Gerçekcihaz logu olmadığından resetin kesinnedeni veya çözüldüğü iddiaedilmez.

## D-051 · 2026-11-15 · V187 — simülasyon kimliği ve forma kaynağı ayrıdır
Turnuva team.id=studio-providerId kalır. kitCatalogId yalnız manifest çözümlemesini kanonik kulübe bağlar; geçmiş takım tanımlarına kendiliğinden yeni sezon forması atanmaz. Ham/kayıtlı Conceptanalizleri görsel seçimde Catalog.pair'dan geçer, analiz ve fizik tekrar yazılmaz. Pembe keeper-glove parçaları bozuk doku veya oyuncunun elinde bir sevinç nesnesi değildir; normal11v11kaleci ekipmanı olarak korunur. Bilinen gerçek asset başarısızsa sessiz düzrenk turnuva videosu üretilmez.

## V234 / T-382 — deterministik hareket ve ortak arena yüzeyi (2026-11-23)
- Mocap'ın çizim anında hızla değişen adımını geçmiş karelerden entegre etmek yerine1.42m sabit referans ve mevcut doğrulanmış boy ölçeği kullanılır. Ön izleme/geri sarma/export aynı mesafede aynı poza gider; doğrulanmış yeni tracking verisi iddiası yoktur.
- Arenanın PBR haritaları ortak pitch-detail kaynağından paylaşılır. Yapraklar low/mobileExport'ta kapalıdır; high38k/balanced18k,6kenar ve8oyuncuyla sınırlıdır. Yeni dış varlık yok.
- Savunma/kaleci iyileşmesiyle bazı5v5örneklerinde gol/şut azaldı. Açık koridor ve beceriye bağlı tek vuruş tercihleri artırıldı; sonucun fiziksel kalması, her seed'de daha çok gol elde etmekten önceliklidir. Ham karşılaştırma research/football-upgrade-v234 içindedir.

## V235 / T-384 — hafta/tur bazında ayrı dosya ve bağımsız hız
- Kullanıcı eşit uzunlukta parçalar değil, tam haftayı/turu ve onun sonuç ekranını içeren dosyalar istedi. Sınır gerçek round-summary bitişidir; ilk parça0'dan, son parça tam turnuva sonuna kadar gider.4takım lig/8takım kupa3parça;4takım kupa2parça; diğer ligler gerçek hafta sayısıyla ayrılır.
- Bölüm üretimi mevcut fikstür/sonuçları değiştirmez; renderer aynı kaydı mutlak kaynak zamanında oynatır. Sesler seçilir ve bölüm başlangıcı çıkarılıp hıza bölünür. Son kare sonraki bölüme geçmez.
- Hız her bölümün kendi seçimi,1.0–3.0x/0.1adım; dosyalar bölüm×oran bazında ayrı saklanır. Bir seferde yalnız seçili dosya hazırlanır; önce tüm uzun videoyu hazırlama şartı yoktur.

## 2026-11-23 · T-385/T-386 · Fiziksel file ve erken bitiriş
- Ayak tenisinde 12.8/18m saha aynı PBR/çizgi/file modülünü kullanır. Süpürülmüş top küresi file dikdörtgeninin ön yüzüne temas eder; hız/sürtünme ile geri döner. Rastgele file üstünden karşı tarafa taşıma kaldırıldı. Kaydedilmiş temas noktasına bağlı deterministik esneme, yeniden aramada aynı görünür.
- 11v11 açık şut açısı merkezde 16.5m içinde değerlendirilir; arkada kalan savunmacı tek başına şutu ertelemez. Sahip finişör açık açıda durup vuruşa hazırlanır. Paylaşılan SHOT kaynak saati korunur: yalnız oyuncuların aynı konumda tuttuğu hazırlık aralığı video zamanından çıkarılır. Koşu hızlandırılmaz, kök/top ışınlanmaz; tekrar son hazırlıktan başlar.
- Kaleci öne çıkışı hücumcunun kale tarafında 1.1m pay ile sınırlı, erken vuruşta ek yapay rush yok. Yakın/boş kalede gol olmayan yayımlanmış sonucu yapay wide/high ile gerçekleştirme; gerçek kurtarış/blok/direk mümkün değilse mevcut skor koruyan koreografi geri kazanımı geçerlidir. Gol ekleme/goalLedger değişimi yok.
- Kullanıcının özgün Jackson videosu/seed'i elde değil; GS/Aston Villa genel senaryoları ve fiziksel sınırlar doğrulanır, bire bir replay tekrarı iddia edilmez.
- Regresyonda başlangıçta zaten açık açı varken possession ilk iki örnekten önce run'ı reddediyordu. Sahip doğru finişörse iki sabit fiziksel örnek kaydedilip aynı fırsata bağlanır; başka oyuncuya/sahipliğe atlanmaz. football-fixes mevcut testi gevşetilmeden korunur.

## 2026-11-23 · T-387 · Futbol bowlingi ve haftalık ikililer
- Futbol bowlingi ayrı `bowling.html` girişidir; ayak tenisiyle aynı `footvolley-ui` oyuncu/kaynak/forma/numara, yıldız/efsane, iki oran ve VideoCore hattını paylaşır. Tek UI otoritesi, moda özel `bowling-engine/venue/audio`; normal futbol verisi/goalLedger/PHP bülten akışı değişmez.
- Kullanıcının dört vuruş kararı varsayılan tarafta dört gerçek vuruş (toplam8); 2v2’de ilk oyuncu2, ikinci oyuncu2 vuruş. Bu kısa kapışmada bonuslar yalnız kalan vuruşlardan gelir; sınırdan sonra ek bonus vuruşu yok. **Standart tam bowling maçı değildir**, menü bunu açıklar. Ek `4 frame` seçimi klasik strike10+sonraki2/spare10+sonraki1 ve son frame bonuslarını tam uygular; en çok120 puan. Beraberlikte kazanan uydurulmaz.
- Top ortak BallAero (0.11m/0.43kg), kulvar1.067m/head pin18.288m ve on kuka; pin darbesi/komşu temasları/oluk, kaydedilmiş fiziksel devrilme. Animasyon yalnız kaydı gösterir; strike kotası/sonuç yazma yok. Salon, ahşap deseni, taktik panoları, sesler ve markasız krampon ayrıntıları özgün prosedürel üretim; mevcut sporcu/forma/yüz/top sistemi korunur.
- `DuelAnalysis` mevcut rol öncülleri, açık oyuncu nitelikleri ve varsa kadro reytingini kullanır. Teknik varsayılan seçim, gerçek futnet vuruş hata payı ve bowling isabeti aynı profile dayanır. Yüzdeler kalibre edilmiş gerçek bowling/futnet tahmini diye sunulmaz. Görsel forma/numara değişimi sonuç tohumunu değiştirmez.
- Haftanın maçından açılan `footvolley/bowling` sekmeleri2v2 varsayılandır; seçilmiş güncelXI/bench/eksikler, fixture id/seed taşınır. Oyuncu değişiminde analiz geçersizleşir, Analiz et ve hazırla ile profil/tohum/fizik yeniden kurulur. Kaynak XI’da eksik null alanlar mevcut bilinen kadro verisini silmez. Ana 11v11 analizine sonuç geri yazılmaz.
- Ortak scene yalnız isteğe bağlı BootDetail çağırır; ek dosyayı ayak tenisi/bowling yükler. Kimliğe göre orijinal renk/bağcık/yan panel/taban dişleri;9m dışı ayrıntı LOD, paylaşılan kaynaklar world.dispose tarafından silinmez. Ana kök/top/IK değişmez.
- Son sağlamlaştırma: katalogda olmayan haftalık takım, sağlanan geçerliXI ile kendi adı altında içe alınır; yüklenemeyen id sessizceGS/FB olmaz. Olukta ortak top fiziğine sürekli yüzey/yanal kanal tepkisi uygulanır; doğrudan yana/aşağı konum atamasıyla giriş yapılmaz.

## 2026-11-23 · T-388 · Bowling sunumu, temas yüzeyi ve ortak sonuç kartı
- Geniş kamera boş salon köşelerine göre değil, gerçek oyuncuların ayak/başları ve aktif kulvara göre çözülür. Sis mesafesi salonun dışında kalır. Eski yalnız boş kutu köşelerini doğrulayan browser ölçütü yerine gerçek oyuncu piksel boyu, aksiyon güvenli alanı ve sis mesafesi doğrulanır.
- Oluk üzerindeki dolu yaklaşma platformu/halı kaldırılır: yaklaşma yalnız faul çizgisinin gerisinde, kulvar top0m, oluk tabanı−0.12m. Ortak BallAero korunur; kenar küre teması geometrik normaliyle nüfuzu/negatif normal hızını çözer. Top görselini yukarı kaydırarak fizik hatası gizlenmez. Çizgi/mat ince boya katmanıdır.
- `result-card` bowling, ayak tenisi ve5v5 bağımsız/haftalık/turnuva sonuçlarında mevcut iki takım ve gerçek yayın şablonunun lig logosunu kullanır. Kazanan ilk sütuna taşındığında skor ve istatistik de aynı kimlikte taşınır. Beraberlikte kazanan uydurulmaz. Şablonsuz maç Next90Sim, kullanıcı isteğiyle stüdyoda lig kimliği seçilebilir. Bu açık kullanıcı isteği, eski stüdyo panolarında lig markası bulunmaması kuralının yalnız sonuç kartı için istisnasıdır.
- Bowling aktif ismi gerçek aktör başının dünya konumundan projekte edilir. Alt panel vuruş/frame, gerçek oyuncu, canlı devrilen kuka ve hesaplanmış toplam/bonus durumunu ayırır; fizik bitmeden kesin pinfall göstermez. Kapanışta fiziksel son pozdan sürekli yürüyüş, seçilen1/2kazanan için ortak fistPump, eşit12+12 taraftar ve kazanan bölümünün zamana bağlı tepkisi vardır.
- Ön izleme ve MP4 aynı `BowlingAudio.events` özel ses anahtarı/kazanç/sürelerini kullanır. Yeni VideoCore alanları opt-in; diğer modların eski ses kazançları değişmez. Encode girişindeki eski olay beyaz listesi özel audioKey olaylarını da korur; aksi halde ön izlemede duyulan düdük/sevinç/marş MP4’ten düşer. exportAudioEvents regresyonu ve gerçek AAC enerji kontrolü bu sınırı kapsar. Özgün prosedürel gerçek düdük, ayak-top ve ahşap kuka darbeleri, sakin oda ve alkış kullanılır. Kazanan gerçek takımsa mevcut team-audio kataloğundaki kayıt yüklenir; bulunmazsa genel sevinç sürer. Oyuncu kapışmasına forma takımının marşı kendiliğinden atanmaz.

## 2026-11-23 · T-389 · Bowlingde mevcut sesler ve sessiz boşluk
- Kullanıcı özel üretilmiş oda/düdük/alkış ve kapanış fonunu reddetti. Ön izleme ve MP4 artık PULSE_AUDIO.whistleRestart (Penaltı) ve PULSE_AUDIO.goal (5v5/normal kutlama) kayıtlarını aynen çözer. Kayıt yoksa sentetik ses uydurulmaz. WinnerSong ve bitiş düdüğü kaldırıldı.
- Ön izlemede ambient loop yok; ortak VideoCore’un ambient girişine sıfır buffer verilir. Böylece varsayılan mix yolu da fon üretemez. Sesler yalnız olay anlarında gelir. Labut ve kick PCM hash’leri V237 ile aynı kalır; ses üretici RNG’nin önceki tüketimi korunur.

## 2026-11-24 · T-390 · Ortak koyu yeşil saha paleti
- Kullanıcının ilk eski videosundaki koyu/canlı yeşil ve belirgin biçim şeritleri referanstır; ikinci güncel videodaki sarımsı/soluk görünüm istenmiyor. Ortak pitch-detail PBR malzemesi yüzeye özel emerald-v239 paleti uygular. Ekran geneline renk filtresi, pozlama veya ışık değişimi yapılmaz; forma/logo/ten/HUD renkleri etkilenmez.
- Mevcut2k/1k CC0 çim albedo/normal/roughness/detail, mipmap/anisotropy ve mesafeye bağlı yakın çim ayrıntısı korunur. PBR yüklenemezse ortak doygun yeşil fallback vardır. Yakın3Dçim dip/uç tonları da aynı ailededir; malzeme shader cache anahtarı sürümlüdür.
- Japon/5v5 saha çevresi aynı PBR yoluna bağlanır. Arena4m şeritleri ve yakın çim uMow fazı aynı hizadadır. Ayak tenisinin iki saha boyunda5.25m ortak dünya şeritleri, saha sınırına kırpılmış ve çizgilerin altında duran az sayıda düzlemle çizilir; çevredeki çim ve yakındaki bıçaklarla aynı faz kullanılır.
- Değişiklik yalnız görseldir; fizik, alan boyutları, top/oyuncu pozları, skor, sonuç, seed, ses ve zaman çizelgesine yazılmaz. Kontrol matrisinde gerçek modlar/iki oran, mobil kalite profili, hava dönüşü ve başarısız PBR yüklemesi ayrı doğrulanır; fiziksel Safari veya gerçekGPU performansı iddia edilmez.

- Son kullanıcı açıklaması: ayak tenisinde iç saha çevreden farklı olabilir, oyun alanı çizgi ve rengiyle belli olmalıdır. Bu nedenle iç zeminde/şeritlerde kontrollü1.12lineer renk çarpanı vardır; ton farkı aynı yeşil ailede kalır. Görsel kontrolde geç eklenen court malzemelerinin envMapIntensity1 ile ana sahanın.26 değerinden ayrıldığı görüldü. Ortak PBR/fallback roughness.98 ve HDRyansıma.26 olarak eşitlendi; belirginlik rastgele parlama ile değil bilinçli iç saha tonu/beyaz çizgi/koyu sınır ile sağlanır.

## 2026-11-24 · T-391/392/393 · Sabit taraf sırası, ortak sonuç şablonu ve bağımsız senaryo
- Kullanıcının son tasarım yönlendirmesi önceki karta basit dönüşü aştı: turnuva/haftalık5v5 sonucu normal11v11 Broadcast.drawResult/drawPanel üzerinden kompakt opt-in çizilir. Aynı gerçek lig arka planı/arma, ev-sol/deplasman-sağ, mevcut gol olayları ve yalnız şut/pas/kurtarış. Normal11v11 yerleşimi değişmez. Ortak bowling/ayak tenisi/bağımsız5v5 ResultCard da kazananı sola taşımaz; kazanan etiketi kendi tarafındadır. Penaltı sonucu varsa galibi skor eşitliğinden değil maçın winner alanından alır.
- Yeni simülasyon kodu model analizinden bağımsızdır. Boş alan Scenario.fresh ile yeni akış; dolu sayısal/NEXT90 kodu aynı seed. Temel oyuncu verileri, kazanma payları ve haftalık orijinal payload değişmez. Her yeni seed farklı skor zorlamaz, yeniden örnekleme ile skor seçmez. Ön izleme/geri sarma/MP4 aynı oluşturulmuş contest'i kullanır. Ayak tenisi/bowling ve penaltı için açık alan ve TR/EN açıklama vardır.
- Ücretsiz yüz/hareket araştırması salt kaynak incelemesidir: paket/model indirme, dönüştürme veya oyuna ekleme yok. Mevcut MPFB baş sistemi ve SoccerViewer animasyonları yeni kaynak gibi sunulmaz. Gerçek3D kafa havuzları, FM fotoğraf paketlerinden ayrılır; PES/FMDL veya FM27 RFH oyunumuza doğrudan GLB olarak takılamaz. Büyük takım tam kadro kapsamı indirilmiş dosyalardan doğrulanmadı.

## 2026-11-24 · T-395 · 5v5 sonucunda gereksiz rol yazısı yok
- Kullanıcı skorun sonucu yeterince anlattığını belirtti. Ortak Broadcast kompakt sonucundaki rol/galip satırı kaldırılır; bağımsız5v5 ResultCard showOutcome:false kullanır. Takım sırası veya fiziksel sonuç değişmez. T-394 kaynak edinimi bu küçük teslim sırasında sürer; tamamlanmış yüz paketi olarak raporlanmaz.

## 2026-11-24 · T-396 · Hızlı sunum, aynı fizik
- Fizik motoru tekrar ayarlanmaz. Her roll tüm fizik karelerini ve temaslarını korur; sunum son temastan en az.70sn sonra boş kuyruğu keser. Puanların byte/sonuç eşitliği önceki V241 referansından doğrulanır. Kullanıcının beğendiği final kartı/seslere dokunulmaz.
- Labut kamerası topun yeni konumunu izlemek yerine sabit pin alanını güvenli HUD izdüşümüne sığdırır. Salonu gösteren açı da devrilmede labutlara keser; rastgele/süreye bağlı smoothing yoktur.


## 2026-12-01 · V275 · Aylık house rules and common physics
User explicitly changed the V274 research-only scope to implementation. Use a new rule/recording module around existing BallAero and OpenFootball rather than a new football physics solver. Each selected person owns their months, kit and face across keeper swaps. Rule variants are exposed as house rules; no universal official scoring claim. Final two allow own lift, explicitly labelled, without silently forcing penalties. No fabricated winner if the playing-time cap expires. New geometry/code is original and reuses local shared assets; no heavyweight third-party download. Carball weather presentation uses common Weather and doesn't silently change its already balanced car/ball simulation. Goal replays use the goal being replayed to identify cheering fans despite rewound physics time.

## 2026-12-04 · V306 · Günün Kuponu: kaynak ve sunum sınırları
- Kullanıcı: mevcut hiçbir şeyi bozmadan ayrı mod. Bu yüzden `api.php` yerine ayrı `kupon-api.php`; bülten/tahmin/cron akışına bağ yok.
- Oran kaynağı BSD konsensüs (çok sitenin ortalaması, ücretsiz paket). İddaa için resmî API yok; `sportsbookv2.iddaa.com` gibi belgelenmemiş adresler kazınmaz. Gerçek İddaa oranı gerekirse ücretli lisanslı sağlayıcı (NosyAPI, Odds-API.io) ayrı karar olarak eklenir.
- BSD veri lisansı (v4.0): verinin kendi uygulamamızda gösterimi ve türetilmiş çıktıların (kupon, olasılık) yayını serbest; ham verinin yeniden dağıtımı yasak. Sayfa yalnız seçili maçların sınırlı türetilmiş verisini gösterir; BSD medya logoları kullanılmaz; videodaki armalar sitenin kendi `assets/logos` arşivinden (diğer modlarla aynı) BSD kimliği→`bsd-clubs.json`→katalog eşlemesiyle gelir, eşleşmeyen takımda baş harfli rozet.
- Sunum: bahis sitesi adı/bağlantı/kod yok; "kesin/banko/garanti" yok; her videoda +18 ve "bahis tavsiyesi değildir"; tutma ihtimali her zaman gösterilir. Testler bu kelimeleri denetler.

## 2026-12-04 · V307 · Kupon kaynağı iddaa (V306 kararının değişmesi)
- Kullanıcı açıkça iddaa verisini istedi ("iddaa olabiliyorsa onu kullan, BSD arkada dursun; kapanırsa ben söylerim"). V306'daki "iddaa adresleri kullanılmaz" kararı bu istekle değişti.
- Yalnız iddaa.com program sayfasının ziyaretçi tarayıcısında kendi yüklediği herkese açık JSON uçları kullanılır (bülten `events?st=1&type=0&version=0`, `competitions`, `get_market_config`, maç detayı `event/{id}`); giriş, anahtar, Cloudflare/captcha aşma yok. Adresler sayfa açılışındaki ağ trafiğinden doğrulandı, tahminle uç aranmadı.
- Yük: bülten 5 dk, maç detayı 5 dk, lig/pazar adları 24 saat önbellek; tek ziyaretçi işlemi en çok 1 bülten + seçili maç sayısı kadar (≤30) istek. Kaynak çökerse son iyi kopya "stale" olarak verilir.
- Olasılık: model yok; ihtimal iddaa fiyatından marj çıkarılarak (münhasır pazarlarda tam, oyuncu/istatistik listelerinde maç marjı × 1,07 ile tahmini) hesaplanır; "edge"/değer iddiası yapılmaz. Kaynak videoda ve açıklamada "iddaa bülteni" olarak adlandırılır.
- Geri dönüş: `config.php` içinde `'coupon_source' => 'bsd'` (ya da `NEXT90_COUPON_SOURCE=bsd`) eski BSD akışını bire bir açar; BSD kodu silinmedi.

## 2026-12-04 · V308 · Kupon kuralı ve analiz kaynağı
- Kullanıcı kararı: seçilen maçların tamamı her risk kuponunda yer alır; düşük risk kuponu (2+ maçta) toplam oran 2,00'ın altına düşmez. Risk seviyesi pazar/oran seçimiyle ayrışır, maç ayıklanmaz.
- Kullanıcı kararı: analiz için BSD kullanılmaz ("onu unut"); yalnız iddaa'nın kendi istatistik servisi (son maçlar, rekabet geçmişi, puan durumu) ve sitenin kendi kaynakları. BSD kodu yalnız `coupon_source => 'bsd'` yedeği olarak durur.
- iddaa puan durumu yanıtındaki `shi/sai` maça göre değişmiyor (ligde tekrar ediyor); takım satırları maç kartının `shi/sai` değeriyle bulunur.
