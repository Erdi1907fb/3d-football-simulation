## V460 · Codex · 2027-01-02

T-700 · 11’e 11 tahmin ve maç özetlerinde human-pace.js içindeki supportRuns, mevcut koşu çözümünden sonra topsuz oyuncuları yönlendirir. Taşıyıcı, temas ve ofsayt anları, ihraç edilen oyuncular ve şutun son bölümü korunur. Kademeye giriş, pas açısı ve kalecinin yakın direğe göre çıkışı maç zamanında bir defa hesaplanır. player-motion.js topu rakipten saklama mesafesini, athlete-motion.js omuz ve dengeyi, player-acts.js ve scene.js koşarken müdahalenin gövdeye etkisini yönetir. Tahmin modeline, rapora ve maç verisi kaynaklarına dokunulmadı.

## V459 · Codex · 2027-01-01

T-699. The 11v11 opening and finish share a per-defender recovery plan in human-pace.js. An ordinary reach stays upright unless the run slows enough to support a slide. The finished-match path uses its planned slide or poke. Both scene poses and captured clips respect the standing decision. No changes to the prediction ledger or event timing.

## V458 · Codex · 2027-01-01

T-698. The 90-minute score and finished studios share five optional looks. Default remains plain. Stadium and Derby use cached scenery, the chosen kits in single view and board colours for a group. Prestige uses assets/predict/prestige.webp, a two-strip decoration atlas listed in the updater. The two 11v11 films share pressure-aware rolling touches, grounded pass progress and balance poses. The replay ledger, target scores and training data formats are unchanged.

## V457 · Claude

T-692 – T-697. Clubs without a textured kit wear a shirt drawn in this season's real colours and pattern with their own crest (`club-kits.js`, `kit-draw.js`); short club names from match reports resolve to the right club. Crests that match the board behind them get a thin light rim. The 11v11 body has a flat chest, a slim waist and a closed collar. Short beards are laid softly over the skin, dark hair is matte and six torn faces are repaired. In phone format the summary camera stays closer to the play.

## V456 · Claude

T-686 – T-691. The list of 3D heads and every head file are asked for again when a request drops, so nobody who has a head in the package falls back to a photo face; `KNOWN` joins thirteen checked players. The relief of 335 heads is read the right way round, so their faces are no longer grey. A save with no corner or second shot after it stays in the keeper's gloves. The half-time and full-time panels name each scorer once with all minutes; the V451 goal balls are gone. Team-mates keep their distance and the back line stays level in summaries and forecasts. After the last whistle of an 11v11 film the home crowd cheers a win or boos a defeat; a draw stays quiet.

## V455 · Claude

T-682 – T-685. A scored shot passes beside the keeper, who dives for it; one man presses the carrier while the next covers; the referee keeps off the ball and out of celebrating players; a booking is a scene of its own that fits portrait and landscape screens. Drawing and movement only: scores, scorers, minutes and film lengths are those of V454.

## V454 · Claude

T-678 – T-681. 11v11 defenders contest carries and passes with legs, shoulders and slides (`Next90HumanPace.tries`, shared by summaries, forecasts and the build-up); bodies keep their distance; beaten keepers go in time; the open mouth and the eyes of multi-piece scanned heads sit where they belong; waiting team-mates join the celebration. Drawing only: scores, scorers and minutes are those of V453.

## V453 · Claude

T-668 – T-677. 11v11 movement obeys human acceleration and braking (`human-pace.js`); feet meet the ball; contact shakes bodies; faces show moods (`face-mood.js`); shirts and shorts flutter; every man has his own gait and strike; defenders shelter each other (`team-shape.js` `shelter`); keepers get up, set themselves for the second ball and bring a held ball back into play. A player without a picture wears a typical face, the mean of nine portraits (`assets/faces/blend`). New supporters. The package covers V450–V452 as well, the site still runs V449.

## V452 · Claude

T-662 – T-667. Bodies and shirts are cut anew on the shared mesh (`kit-tailor.js`): sloping shoulders, tapered waist, straight hem, folds that follow the movement; nine body morphs rebuilt on the finished cloth. A player without a reviewed build gets one from height and weight. Endings are walked with foresight (`end-sequence.js` `walk`/`course`), so nobody is pushed aside in one frame. Warming substitutes survive minute 66. Officials have natural skin. Results, scorers and minutes are untouched.

## V451 · Claude

T-655 – T-661. 11v11: crowded boxes at corners and free kicks (`box-scrum.js`), a heap on the scorer, small goal balls beside the name of a man with two or more goals, reactions after a chance that failed and, in summaries, a one-second close picture of the shooter. The game's other modes (penalty, free kick, crossbar, shootout, Japon goal, 5v5, foot tennis, bowling, footbasket, tournament penalties) use the same act book as 11v11. Face photos lose hard lamp stains, real heads mirror the sky like the body, three heads got natural hair. No counter or corner goal labels. Results, scorers and minutes are unchanged.

## V450 · Claude

T-649 – T-654. 11v11 defenders fight for the ball (`duel-motion.js`): side-on containment, shoulder duels, late legs, blocks. Attacks gained feints, backheels, overlaps and box runs; strikes have a real back-swing; long balls skip on; keepers save with the foot and punch and no longer teleport off their line; bodies tire and collect grass; the crowd rises and despairs. In the single-match film every goal attack shows its kind (counter, corner, cross, header, free kick). Results, scorers and minutes are unchanged.

## V449 · Claude

T-645 – T-648. 11v11 bodies flow: a pose that changes in one frame is spread over a quarter of a second (`people-motion.js` `flow`), strikes swing through the ball, keepers step sideways, shoulders are round and the ball grab from the net is a real running lunge. Summary defences drop before the ball, midfielders get goal-side, the box and the far post are marked and two men offer themselves to the carrier. Results, scorers and minutes are unchanged.

## V448 · Claude

T-639 – T-644. The Scottish Premiership (`sco.1`) is a full league in every mode: odds, forecasts, learning, finished matches, summaries, squads with photos, crests and theme. 11v11 films gained giant corner screens with the league emblem between the figures, card displays before the kick-off, a chasing side that runs the ball back from the net and beaten players on their knees after a deciding goal. The single-match film has a humming frame with a metal ring and a block shield. Scores, scorers, minutes and forecast lengths unchanged.

## V447 · Claude

T-638. The score forecast and finished-match page offers two 9:16 covers: the classic board (`-cover.png`, unchanged) and the lit badges just before their collision (`-cover-logos.png`), for single, one-league and multi-league videos in TR and EN.

## V446 · Claude

T-632 – T-636. 11v11 summaries read the goal mouth the right way round and turn every real shot into a believable scene (misses near the goal, held or pushed‑wide saves, a defender near an open shooter); forecast matches follow the same rules with unchanged scores, scorers and minutes. Saves, misses and blocks carry names. Missing faces are matched by other forms of the name or laid from the photo with face landmarks. Ball ahead of the dribbler, held ball at the chest, symmetrical goalkeeper stance, substitutes clear of photographers.

## V445 · Claude

T-630, T-631. Score engine `score-engine-445`: the side comes from the match, the score from what its round is still owed, so high scores appear about as often as the forecasts expect them. Goal totals are learned per league from closed rounds. La Liga and Bundesliga rounds close again although their calendars carry one placeholder day per round. Films unchanged.

## V444 · Claude

T-629. League names: a league that iddaa opens after the daily list was stored gets its name at once (new list at most once a minute, names seen once are kept, our own leagues are also known by their iddaa number), and England, Spain and Italy are recognised on the server despite the Turkish İ. Films and the engine unchanged.

## V443 · Claude

T-628. Single-match film: a goalkeeper's glove stays printed for half a second where a shot was saved and the ball springs off it; the scorer is announced on an armband in the club colours that unrolls, pulls tight and rolls up again. Length, cues and boards unchanged.

## V442 · Claude

T-625…T-627. Bodies stand upright again (the hips are reset before every pose), players no longer turn there and back, known passes and shots never go through a body, a beaten goalkeeper stays down and gets up. The live board of the Premier League and the result tables of all competitions fit portrait and landscape without squares behind the marks. The 11v11 summary opens for 1.5 s with "MAÇ ÖZETİ" / "MATCH HIGHLIGHTS".

## V441 · Claude

T-621…T-624. 11v11 films: `assets/team-shape.js` places everybody without a part as a team after the attack is decided; the referee runs in the openings too; new body, kit and movement layers (`people-motion`, `player-acts`, `mocap-people`, `kit-tailor`, `bench-life`). New forecasts (`expanded-v3`) carry own goals, goal-line clearances, empty-net goals and open-goal misses at measured frequencies. No pass to an offside player in summaries. Result tables of en.1, es.1 and de.1 use the league's colours. A fixture named differently by iddaa and the match list is found by club identity.

## V440 · Claude

T-620. Half-time and full-time changes run smoothly: the 11v11 result table leaves completely with its break, the single film's pitch settles and rises instead of switching in one frame. In 11v11 films and summaries the home crowd boos an away goal (`varBoo`) until the celebration ends.

## V439 · Claude

T-619. New section "Maç Özeti (11v11)" (`mac-ozeti.php`): played matches retold in the 11v11 studio from the real record (`server/match-summary.php` → `assets/match-summary.js` → `assets/real-match.js`). Extra time included; matches without a shot record have no summary. Officials are drawn once and their cards are visible in every 11v11 film. The Premier League lion stands alone.

## V438 · Claude

T-618. Eredivisie (`nl.1`) and Belgian Pro League (`be.1`) run on the shared league path (fixtures, forecasts, learning, finals, goal details, crests, kits). Single films: badge clash, moving goal net, corner flags. Boards: `assets/board-fx.js` with badge domino, goal net and one wave after each whistle.

## V437 · Claude

T-617. Finished-match posts have a short name (clubs or league, then "Match Result(s)") and a plain, animation-style description with five tags. The films are unchanged.

## V436 · Claude

T-616. Football prediction films have an empty foot (no "18+ · statistical prediction" line) and simulation-style captions, after TikTok took boards down under regulated goods and services. Titles, header words and everything else in the film are unchanged.

## V435 · Claude

T-615. Optional video concepts in a block of their own on the prediction and finished-match pages; the first is Christmas. "None" is always the default and draws exactly the V434 film. Registry: `assets/predict-concepts.js`.

## V434 · Claude

T-614. Goal celebrations are back to their length before V432 (5.6 s windows, fading from 3.4 s) for both sides; the visitors keep their own far-end sound. Boards: 3.4 s again.

## V433 · Claude

T-613. Single-match films: faint home whistles while the visitors pin the home side back (`crowd.restless`), and the shot map after the half-time and full-time whistles (`shotMap`). Boards: every match locks in its own stoppage minute with an MS stamp between the scores (`show.locks`), one full-time whistle with the last match.

## V432 · Claude

T-612. Goal celebrations last about 8.5 s (visitors 6.6 s) and fade under the next attack or a whistle. Single-match films: visitors' goals use the far-end cheer after a short silence (`crowd.away`, `awayEnd`). Multi-match films: lighter far-end cheer for away goals, scorer names up to seven matches.

## V431 · Claude

T-611. Penalty wording TR/EN, earlier penalty camera, club-name casing, light rim for crests that vanish on dark panels (baked into 19 shipped files, `litCrest` at runtime for the rest).

## V430 · Claude

T-610. Single-match films stage penalties (award, taker, whistle, run-up) through `hold.penalty`.

## V429 · Claude

T-609. se_pick receives the scores already shown in the round (se_slate/se_used). ESPN snapshots carry a goals line. A forecast without a price or goals line is rebuilt once when ESPN opens it.

## V428 · Claude

T-608. Single-match film: every goal, VAR check and chance finishes before the period's whistle. Clear chances (danger >= .25) have no fixed ceiling.

## V427 · Claude

T-607. server/score-engine.php owns every new forecast (policy best-score-v427). storage/score-engine.json holds learned club strength and weights. A priceless forecast is settled once when iddaa opens the match.

## V426 · Claude

T-606. GOAL_DETAIL_VERSION is 4 (kept matches are fetched once more for VAR decisions). assets/var-boo-data.js is a user-supplied YouTube recording without a verified licence.

## V425 · Claude

T-605. Round 5 on 23 December: 11 of 11 matches have cards, 8 of 11 statistics. GOAL_DETAIL_VERSION is 3.

## V424 · Claude

T-604. story.half, story.corners and story.offsides are new optional fields; GOAL_DETAIL_VERSION 2 refetches kept matches once.

## V423 · Claude

T-603. Checked with the real calendars of nine leagues: Greece gets Olympiacos-AEK (week 13), Saudi Arabia two week-9 matches, the others are unchanged.

## V422 · Claude

T-602. All 474 club entries of the live archive on 23 December resolve to a crest.

## V421 · Claude

T-601. assets/audio/crowd-goal.mp3 is cut from a recording supplied by the owner (Freesound 528799, D.jones). Its licence page could not be opened from the build container; see ASSET-LICENSES.md.

## V420 · Claude

T-600. 26 competitions in the archive and review. server/goal-details.php (gd_*) adds how/body/assist/path to goals and type/gy/gz to shots. Super cups are not in BSD and rely on optional FotMob shot fields (names not verified live, FotMob is blocked from the build container). Turkish Cup has goals and assists in BSD but no shot map.

## V419 · Codex

T-599. Multi-match and mixed competition videos now use one timed closing segment per knockout match with crests, competition badge and avatar.

## V418 · Codex

T-598. Inter–Lazio 1–2 is in the Italian Super Cup archive with three goals and 92 momentum points. V417 Greek league and Saudi Super Cup support is included.

## V417 · Codex

T-597. Greek Super League and Saudi Super Cup are included in the 25 studio competitions. The dated roster fallback is an estimate, not an announced lineup.

## V416 · Codex

T-596. Finished Matches includes the 10 leagues and 13 domestic cups. The initial archive includes five Turkish Cup fixtures on 22 December.

## V415 · Codex

T-595. Normal case for uppercase TFF starters and bench on both new and cached cup replays.

## V414 · Codex

T-594. Amed alias and 32 dated TFF sheets for cup estimates. Keep provider XI priority. Anonymous sides retry, roster-only replays carry prior revision for private score edits.

## V413 · Codex

T-593. Turkish Cup compares TFF levels, group standings and market signals. Dec 22–24 standings fallback is time limited. Other rounds use dated notebooks and TFF tables for mapped IDs.

## V412 · Codex

T-592. Single pressure pitch has a common seam. Both single covers inset for profile crop. Verified matchday stats supplement team profiles.

## V411 · Codex

T-591. Bitmiş maçlarda video altı boş. Üst marka, kaynak bilgisi bulunan stüdyo paneli ve tahmin uyarıları korunuyor.

## V410 · Codex

T-590. Bitmiş maç arşivi 10 turnuvada maç bazında çalışır. Açık ve boşta sayfa 60 saniyede bir kontrol yapar. Cron olağan sıraya ek olarak bitiş saatine yakın ligleri öne alır.

## V409 · Codex

T-589. Tek maç baskı görünümündeki sayıların kontrastı ve çubuk boyları telefon okunurluğu için ayarlanır. Forma seçimleri bağımsız kalır.

## V408 · Codex

T-588. Tek maçta iki tarafın forma seçimi ve renk sırası bağımsız. Otomatik seçeneği yalnız ilgili tarafı başlangıç tercihine döndürür.

## V407 · Codex

T-587. Tek maç baskı görünümünde iki takımın forması ve çizgi/dolgu sırası maç bazında sekmede değiştirilebilir. Katalog ve arma renkleri kullanılır.

## V406 · Codex

T-586. Tek maçta baskı görünümü ortak kayıtla çalışır. FotMob arşivinde şut konumları ve VAR kararı varsa kullanılır. Eski arşivde eksik olaylar üretilmez.

## V405 · Codex

T-585. Liga Portugal pt.1, ESPN por.1, FotMob 61, İddaa 566. 18 takım, 306 maç. History lig arşivi 2018/19–2024/25, şampiyonlar 1973–2025. Oyuncu karşılaştırması altı ligle sınırlı.

## V404 · Codex

T-584. History Studio history.html üzerinden açılır. 248 oyuncu, 64 tam sezon, yedi şampiyonluk serisi. Oyuncu verisi tools/history-data.py ile Kaggle player-scores arşivinden yeniden hazırlanır.

## V403 · Codex

T-583. Aynı tarayıcının diğer sekmelerinde video skoru değiştiğinde açık önizleme ortak kayıttan yenilenir.

## V402 · Codex

T-582. FotMob 55/serie adresinden 18 ve 19 Aralık için beş maç çekildi. Tekli, çoklu ve karma düzende 3-1 akışı eşleşti.

## V401 · Codex

V401. Dokuz turnuva için FotMob kimlikleri 19 Aralık 2026 fikstüründen alındı. Yeni sezon başında tests/teams401.json kapsamını kontrol edin.

## V400 · Codex

V400 Bitmiş Maçlar taramasında bağımsız sıra ve istek sınırı kullanır. İki Serie A grafiği FotMob 5749794 ve 5749796 kayıtlarından alındı.

## V399 · Codex

V399 günlük Bitmiş Maçlar yayını mevcut cron üzerinden sırayla dokuz turnuvayı tarar. Her turda en fazla üç eksik grafik için istek yapılır.

## V398 · Codex

V398 küçük PHP güncellemesi V397 tabanlı. tests/v398.php eksik kadro, önbellek ve tekrar okuma kontrolleri içeriyor.

## V397 · Codex

V397, V396 tabanlı küçük PHP güncellemesidir. Sahne, video çekirdeği ve ilgili sayfalar güncellendi. Analiz ve kayıt biçimleri aynı kaldı.

## V396 · Codex

V396 güncelleyici V393, V394 ve V395 üzerinde 670 dosya ile doğrulandı. Hostinger kurulumunu kullanıcı yapacak. GitHub için önceki V395 aktarım izni reddedildi.

## V395 · Codex

V395 güncelleyici V393 ve V394 üzerinde 670 dosya ile doğrulandı. Canlı kurulumu kullanıcı yapacak.

## V394 · Codex

V393 tabanlı V394 kurucu 670 dosya doğruladı. Canlı kurulum kullanıcıda. Konferans Ligi 18 video tahmininin 16 farklı skoru düzeltildi.

## V393 · Codex

V392 tabanlı V393 kurucu 669 dosya doğruladı. Canlı kurulum kullanıcıda. Fiziksel iOS kontrolü açık.

## V392 · Codex

90 Dakika artık geçmiş 3D karelerini bırakır. Ortak kaydın olayları, skorları ve istatistikleri aynı motordan gelir.

## V391 · Codex

11v11 ve 90 Dakika istatistikleri ortak maç saatinde üretilir. Quiz paylaşım metni 60 modda iki dillidir.

## V390 · Codex

Quiz Studio açık cevapları soru sırasıyla klasik ve etkileşimli kapanışlarda gösterir. Gizli cevaplar soru işaretidir.

## V389 · Codex

Quiz videolarında bölüm etiketi yok. Ana panelde Puanları gizle seçeneği mevcut.

## V388 · Codex

Quiz Studio tüm modlarda dört kapanış sorusunu üç uzunlukta sunar. Türkçe ve İngilizce metinler soru sayısına uyarlanır.

## V387 · Codex

Arma havuzu 1.764 kayıt. V387 puansız videolarda zorluk etiketi ve tüm Quiz sahnelerinde sağ üstte next90sim gösterir.

## V386 · Codex

Quiz Studio 60 tür ve dört seviyeyi destekler. Arma havuzu 1.871 görsel, forma havuzu 349 iç saha, deplasman ve alternatif forma içerir.

## V385 · Codex

V385 ortak tahminde yerel kupa seviye farkı ve düşük olasılıklı fark kontrolünü uygular. Yeni kurulum V379–V384 kaynaklarından 650 dosyayla doğrulandı.

## V384 · Codex

Serbest 11v11 için free-football.js maç bağlamını aktarır. possession-engine.js içinde attackOptions sadece serbest oyundaki saha oyuncuları için çağrılır. Kayıtlı skor akışı korunur.

## V383 · 2026-12-15 · Codex

11v11 top taşıma ve savunma için player-motion, match, football-intent ve possession-engine. Ortak yürüyüş için athlete-motion. Penaltı, 5v5 ve araba futbolu ayarları kendi motorlarında. tests/v383-turns.cjs iki yöndeki dönüş, üç hızda ayak basışı ve 5v5 yaklaşmayı denetler.

## V382 · 2026-12-15 · Codex

11v11 analiz maçlarında match.js, serbest oyunda possession-engine.js adım ve baskı verisini player-motion.js üzerinden kullanır. scene.js yeni hareketleri oyuncu alanlarıyla etkinleştirir.

## V381 · 2026-12-14 · Codex

server/cup-review.php ile 13 kupa fikstürü cron tarafından sırayla kontrol edilir. forecast-review-*.json içinde partial ilk sonuçtan itibaren görünür. Yalnızca rounds öğrenmeye girer. Kadro değerleri squad-values-*.json içinde özel tutulur. API forecast-review ve skor ekranında toplam 22 turnuva seçilir.

## V380 · 2026-12-14 · Codex

13 ulusal turnuva için assets/domestic-cups.json ortak kaynaktır. Cron dc_warm ile tur başına en fazla beş maç ve 16 PNG işler. Özel crest-library dizinini yedekle. logos.php kayıtlı kimlikleri sunar. Takım ve turnuva logoları kaynağın kapsamına bağlıdır.

## V379 · 2026-12-13 · Codex

V370–378 üzerinden V379 kurulumunda 630 dosya doğrulandı. Test fikstüründe üç düzende indirilen MP4 karelerinde 3-0 görüldü.

## V378 · 2026-12-13 · Codex

assets/predict-ui.js ortak replay ve kadroları hazır tutar. Kullanıcı skor değiştirirse orijinal maç kaydını değiştirmeden hedef skoru yeni 11-11 senaryosuna verir. Bitmiş maçlar salt okunur kalır.

## V377 · 2026-12-13 · Codex

V377 geç gol aralığı assets/predict-video.js içinde, sevinç sesinin yumuşak bitişi assets/predict-audio.js içinde. Testler tests/late-goal-audio.cjs ve tests/v323-results-predict.cjs.

## V376 · 2026-12-12 · Codex

basketbol.html altındaki NBA ve EuroLeague karşılaştırmaları basketbol-api.php?reviews=1 ile okunur. Cron beş dakika arayla bb_window çağırır. Özel dizindeki bb-review-<yıl>-<lig>.json maç öncesi kayıtları, raporları ve düzeltmeleri saklar. Eski tahmin üretilmez.

## V375 · 2026-12-12 · Codex

Quiz’de her bölümün soru düzenleyicisi cevap görünürlüğünü denetler. Karma basketbol videosunda her lig kendi saatini ve ilerleme çubuğunu gösterir. 1440p60 ve iki dil desteği korunur.

## V374 · Football Quiz Studio

Ana menüden quiz.html açılır. Tarayıcı dört gzip veri bölümünü, gerekirse bayrakları yükler. Çizim ve ses aynı zaman çizelgesini kullanır. SekmeVideo videoyu yerelde işler. Kaynak yenileme ve testler için QUIZ-V374.md dosyasına bakın.

## V358 · Bitmiş Maçlar

`bitmis-maclar.php` arşiv verisiyle çalışan ayrı stüdyodur. `api.php?action=finished-matches` turnuva başına en son eksiksiz turu verir. `cron.php`, kapanış raporuyla doğrulanan maçları FotMob etkinlikleri ve xT değerleriyle eşleştirip özel depolamaya yazar. İlk yayımlanan tur Şampiyonlar Ligi 2026–27 6. haftadır. 90 Dakika ön izlemesi ve dışa aktarım aynı sürekli momentum çizimini kullanır.

## V357 · Ortak maç kaydı kapsamı

İddaa etkinlikleri sunucuda 11-11 bültenindeki maç kimliğine bağlanır. Dokuz turnuva iki stüdyoda da sekiz takvim günü kullanır. Var olan tahminler korunur. Doğrulanmış ve yayımlanabilir bir maçın tahmini eksikse, ortak hazırlama çağrısı yalnız o maçı sunucu kilidi altında oluşturur.

## V356 · Ortak 11-11 tekrar kaydı

Altı lig ve üç UEFA kupasında 11-11 Analiz tahmini ve 90 Dakika `replay&shared=1` kaydını kullanır. İlk 11 ve yedekler yayınlanan tahmin revizyonuna bağlanır. 90 Dakika önizleme, kapak ve tüm dışa aktarma biçimleri için ortak olayları bekler. Uzatma süresi 11-11 saatiyle gösterilir.

## V355 · Tamamlanan hafta sonuçları

90 Dakika sayfası dokuz turnuvanın son kapanan hafta veya turunu maç bazında karşılaştırır. `forecast-review&view=latest` mevcut sunucu arşivinden maç önü tahmini ve doğrulanmış skoru döndürür. Yeni tur kapanana kadar önceki rapor görünür.

## V354 · 90 Dakika ortak maç olayları

11-11 tekrar verisi mevcutsa gol, kart, değişiklik ve ortak istatistikler aynı maç motorundan alınır. 90 Dakika Web Worker kullanır. Tek maç görünümünde paylaşılan ilk 11’ler açılabilir.

## V350 · 90 Dakika çoklu lig

İddaa bültenindeki altı lig ve üç UEFA kupası karma videoda birleştirilebilir. Her grup lig rengi ve logosu taşır. Lig ve maç sırası birlikte önizleme, kapak ve dışa aktarmaya yansır.

## V347 · Tek güncel maç önü tahmini

V346’nın ayrı yerel analizini ortak tahmin kaydının güncellenmesi devralır. Cron kapanan verileri kickoff öncesi uygular. 11v11, Kupon ve 90 Dakika ortak xG, olasılık ve senaryoya erişir.

## V346 · Yayımlanmış yerel lig tahminlerinin güncel analizi

Cron, yayımdan sonra tamamlanan UEFA maçlarını başlayan maçlara dokunmadan takım bazında yerel fikstürlere bağlar. Arşivde `domesticOutlook`, Maç Merkezi’nde Analizin dayanakları altında ilk ve güncel değerleri gösterir. Yeni tahminlerde `forecastReview.early.clubSources` turnuva ve takım düzeyindeki ortak katkıyı gösterir.

## V340 · Takım defterleri ve paylaşım dili

İddaa geçmişi maçın turnuvasına göre ayrılır. Kupon, 90 Dakika ve yeni 11v11 tahminleri aynı bağlamı kullanır. Maç merkezi başlıkları yerelleştirilmiş haftanın gününü gösterir. Paylaşım dili bağımsızdır.

## V339 · Haftalık tahmin değerlendirmesi

Hostinger cron işi tamamlanmış hafta ve turları inceleyerek sunucudaki maç önü tahminlerini kesin sonuçlarla karşılaştırır. Kalibrasyon yeni tahminlere uygulanır. Stüdyoların otomatik tahminleri sunucuda ayrı saklanır. Paylaşım açıklamaları kısaltıldı.

## V338 · Moda göre paylaşım metinleri

Maç merkezi, bağımsız stüdyolar ve turnuva bölümleri, seçilen dilde kopyalanabilir video başlığı ve skorsuz açıklama sunar. Günün Kuponu ile 90 Dakika ayrı şablon kullanır. İngilizce Langırt adı sayfada ve videoda Pinball’dır.

## V337 · Paylaşım metni, iPhone kaydı ve forma ayrımı

İki video stüdyosu seçilen dilde skorsuz başlık ve açıklama üretir. iOS dosya paylaşımı uygulama içinde başlar ve gerektiğinde Safari bağlantısı kopyalanabilir. Ortak forma seçimi şort ve çorap kontrastını da hesaba katar. [Sürüm notu](research/social-save-v337/README.md)

## V336 · Kupon JSON’unu videoda yeniden açma

Günün Kuponu, Kupon Sonucu dosyasını açarak kayıtlı maç sırası, seçim, oran ve ihtimallerle aynı kuponu çizer. V2 dosya video ayarlarını ve iki dilli analiz notunu da içerir. V1 okumaya devam eder. Video ve sonuç metni ortak etiket çevirisini kullanır.

## V335 · Değişiklik kamerası, ikinci toplar ve Dev Langırt skor seçimi

Ortak 11v11 sahnesi değişiklik boyunca dördüncü hakeme ve iki oyuncuya kadraj önceliği verir. Değişiklik segmenti ile sonrasındaki oyun akışı ayrı zamanlanır. Uzun taç ceza sahasının kenarına yönelir. Direkten veya kaleciden dönen toplarda iki takımın yetişme ve temas şansı değerlendirilir. Dev Langırt istenen skoru aynı fizik motorunda tohumlu senaryo aramasıyla bulabilir.

## V334 · Araba futbolu yapay zekâsı (topa giriş, yan takla, kaleci okuması), devre/maç sonu hakem çakışması, uzak çekimde okunur kafalar
- Ayrıntı: HANDOFF V334. Kurulum paketi 315 tabanlı (V316–V334).

## V333 · Kupon analizi / kupon sonucu / skor tahmini videolarında 1080p–1440p seçimi
- Ayrıntı: HANDOFF V333.

## V332 · Her diziliş tanınır (rakamlardan otomatik), AEK 4-1-2-1-2 kadrosu düşmüyor
- Ayrıntı: HANDOFF V332.

## V331 · Mod sırası, gerçek sürüm başlığı, araba futbolu golcü fotoğrafı, iddaa yedekleriyle otomatik oyuncu değişikliği düzeltmesi
- Ayrıntı: HANDOFF V331. Kurulum paketi 315 tabanlı (V316–V331).

## V330 · Gerçekçi oyuncu değişikliği (4. hakem LED tabela, el çakma, kulübeye dönüş), haftanın maçları sırası, langırt/5v5 golcü fotoğrafı, ayak tenisi hızlı açılış
- Ayrıntı: HANDOFF V330. Kurulum paketi 315 tabanlı (V316–V330).

## V329 · Tam iddaa sistemi (eski analiz/kadro kaynakları kapalı), veriye dayalı sürprize açık skor senaryosu, eski tahmin temizliği
- Ayrıntı: HANDOFF V329. Kurulum paketi 315 tabanlı (V316–V329).

## V328 · Maç başına tek skor (iddaa verisiyle 11v11); iddaa kadro/isim/teknik direktör eşleşmesi
- Ayrıntı: HANDOFF V328. Kurulum paketi 315 tabanlı (V316–V328).

## V327 · Tahmin videosu sade etiketler; kadro panelinde iddaa nedeni
- Ayrıntı: HANDOFF V327. Kurulum paketi 315 tabanlı (V316–V327).

## V326 · Tek analiz kaynağı iddaa (11v11 tahmin, 100k simülasyon, kupon, skor tahmini); momentumda kart/değişiklik
- `server/iddaa-insight.php`; eski sağlayıcılar pasif (`analysis_source: legacy` ile geri dönüş). Ayrıntı: HANDOFF V326. Kurulum paketi 315 tabanlı (V316–V326).

## V325 · Tahmin videosu: sitenin destek sesi + gol sevinci (sakin), sentez ses yok
- Ayrıntı: HANDOFF V325. Kurulum paketi 315 tabanlı (V316–V325).

## V324 · Lig şablonlu mod tablolarında başlık bandı
- Ayrıntı: HANDOFF V324. Kurulum paketi 315 tabanlı (V316–V324).

## V323 · Kupon sonucu, Skor Tahmini · 90 Dakika, haftanın maçları modlarında lig şablonu
- Ayrıntı: HANDOFF V323. Kurulum paketi 315 tabanlı (V316–V323).

## V322 · Kupon: her risk kuponuna ayrı maç seçimi
- Ayrıntı: HANDOFF V322. Kurulum paketi 315 tabanlı (V316–V322).

## V321 · Kupon: ihtimaller kapalıyken analiz yazısı yok, maç kartı kısa ve ortalı
- Ayrıntı: HANDOFF V321. Kurulum paketi 315 tabanlı (V316–V321).

## V320 · Kupon: ihtimal yazılarını gizleme seçenekleri + risk seviyesine göre maç sayısı
- Ayrıntı: HANDOFF V320. Kurulum paketi 315 tabanlı (V316–V320).

## V319 · Kupon: yeniden analizden sonra eski MP4/indirme bağlantısı temizlenir
- Ayrıntı: HANDOFF V319. Kurulum paketi 315 tabanlı (V316–V319).

## V318 · Kupon yeniden analiz + karma kupon, araba futbolu beraberlik/istenen skor/AI, foto kafa hizalama, penaltı hakemi, pres kayması
- Ayrıntı: HANDOFF V318. Kurulum paketi 315 tabanlı (V316+V317+V318). Açık iş: prosedürel (çizim) kafaların profesyonelleştirilmesi.

## V317 · 11v11 kontra ve taç başlangıçları, duran top hakemi, akıcı koşu/şut, yarı vole
- Top kapma sonrası kontralar (pas arası / top kapma / kötü dokunuş), kısa-orta-uzun taçla başlayan ataklar (elle atış duruşu), penaltı/serbest vuruşta hakem sabit yan duruş ve koşu topun içinden, şut sonrası doğal yavaşlama. Kurulum paketi 315 tabanlı (V316+V317). Ayrıntı: HANDOFF V317.

## V316 · Büyük kulüp atmosferi ve gol bitirişi çeşitliliği
- Büyük kulüpler evde tüm statta, deplasmanda tüm deplasman tribünüyle (bayrak, meşale, tezahürat) daha güçlü; gol bitirişleri örüntüye göre çeşitli (plase payı %45 → %26). Ayrıntı: HANDOFF V316. Kurulum paketi 315 tabanlı.

## V315 · iddaa birinci kadro kaynağı, veri çakışmasıyla kaybolan yüz kalmadı, penaltı final sevinci, 5v5 karartısız açılış
- Canlı maç kadrosu önce iddaa'dan (yayınlandığı an, ~2,5 gün önce; muhtemel/açıklanan), yoksa eski kaynaklar. Kafa/foto: 248 kafa kimliği + 83 yazım + 371 milli baraj + 2117 foto bağlantısı; tüm modlar aynı motordan geçer. Ayrıntı: HANDOFF V315. Kurulum paketi 314 tabanlı.

## V314 · Penaltı kalecisi çizgide, penaltıcı kaleye dönük, yan hakem kafası, ad+doğum tarihi ile gerçek kafa, hızda gövde koşu yönünde
- Ayrıntı: HANDOFF V314.

## V313 · Mevkiye oturmayan sağlayıcı 11'i artık oynuyor
- Canlı maçta sağlayıcının yazdığı mevkiler formasyonu doldurmuyorsa (ör. Fenerbahçe: iki LW, CB yazılmış sol bek) takım atılmaz; ana mevkiyi koruyan gevşek atama. Kurulum paketi 312 tabanlı.

## V312 · Kendi kuponun, işaretleme sırası, araba futbolu tekrar hızı
- Kupon: maçlar işaretleme sırasında (numara rozeti, ▲▼); adım 4'te iddaa'nın tüm pazarlarından 1–3 kendi kuponu, videoda yalnız seçim/oran/toplam (ihtimal, risk, analiz yok). Araba futbolu: tekrarlar video hızında, TEKRAR etiketi skorbordun üstünde, isteğe bağlı hareket bulanıklığı. Video çekirdeği: yavaş karede yanlış "disk/kodlayıcı yanıt vermiyor" zaman aşımı giderildi. Kurulum paketi 310 tabanlı.

## V311 · 1440p video ve çözünürlüğe göre bitrate
- Tüm stüdyolarda 1080p / 1440p seçimi (ortak tercih). 1440p60 80 Mbps, H.264 level 5.1; kaplamalar mantıksal 1080 koordinatta ölçeklenir, sahne/ışık değişmedi. Kurulum paketi 307 tabanlı.

## V310 · Kuponda iddaa adlarından eksiksiz logo
- `assets/club-name-match.js`: iddaa'nın kısa/Türkçe kulüp adları katalog logosuna (lig kapılı, yanlış eşleşmesiz) bağlanır; 6 büyük ligde logosuz takım kalmadı. Kurulum paketi 307 tabanlı.

## V309 · Kupon özetinde takım logoları
- Kupon özeti satırlarında ev logosu (tik ile ad arasında) ve deplasman logosu (adın sağında), HD küçültmeyle; oran notu kağıt kenarından yukarı alındı. Kurulum paketi 307 tabanlı.

## V308 · Günün Kuponu: her maç her kupona, iddaa istatistik analizi, girişsiz video
- Seçilen maçların hepsi üç kuponun hepsinde (maç başına bir seçim, en fazla 10 maç). Düşük risk toplam oranı 2 maçtan itibaren ≥ 2,00; orta ve yüksek bir öncekinin üstünden hedeflenir. Seçimler "bu toplamı tutturan en olası kupon" ilkesiyle (λ ikiye bölme + yerel iyileştirme) yapılır.
- Analiz yalnız iddaa: `statisticsv2.iddaa.com` son maçlar, aralarındaki maçlar, puan durumu (maç kartındaki takım kimlikleriyle) → gol oranları → Poisson (+Dixon–Coles) → ihtimal = %65 iddaa fiyatı + %35 analiz. BSD kullanılmıyor.
- Video: başlık/tanıtım slaytı yok, ilk kare doğrudan ilk maç kartı + sarı kanca notu; her yeni kupon "Sıradaki: …" notuyla açılır; uyarı satırı ünlemle biter; kapanışta HD logo + next90sim.

## V307 · Günün Kuponu: iddaa kaynağı, geniş pazarlar, yeni video görünümü, müzik
- Kupon modu artık iddaa bülteninden çalışır (BSD `coupon_source => 'bsd'` ile geri alınabilir yedek). Pazarlar: MS/ÇŞ/handikap/kaç farkla/ilk golü kim atar, alt/üst + takım golü, KG ve kombinasyonları, İY/2Y/İY-MS, maç ve İY skoru, oyuncu (gol, ilk gol, gol/asist, şut, isabetli şut, asist, kafa, ceza sahası dışı), korner ve takım şut/faul istatistikleri. Video: kâğıt kupon fişi görünümü (Barlow Condensed + Caveat, perfect-freehand kalem izleri), sentezlenmiş chill müzik + olaya bağlı efektler. Ayrıntı: HANDOFF V307.

## V306 · Günün Kuponu (yeni bağımsız mod)
- Ekler: kupon modunda 5 günlük karışık seçim + video kompozisyonu (kupon sırası/uzunluk/hız); set parçalarında koşu topta durmaz, hakem yan durur; 11v11 blok pozunda kayma giderildi. Ayrıntı: HANDOFF V306.

V305 tabanı. `kupon.html` ayrı moddur: gün (bugün +6) ve maç seçimi, BSD model tahmini + piyasa ortalaması oranlarından düşük/orta/yüksek risk kuponu, TR/EN 1080×1920 60 FPS video ve paylaşım metni. Veri `kupon-api.php` → `server/coupons.php` (BSD anahtarı sunucuda, önbellek `storage_dir/coupons`); motor `coupon-engine.js`, video `coupon-video.js`, sayfa `coupon-ui.js`. Mevcut maç/bülten/tahmin akışına bağlı değildir; ana sayfa mod listesinde bağlantısı vardır. Ayrıntı en üst HANDOFF.

## V305 · Gerçek kafa, adım ve sevinç düzeltmeleri (V301–V305)

V300 tabanı. Gerçek 3D kafası olan oyuncuda yalnızca o kafa çizilir: gövdenin kendi saçı/sakalı, eski yüz, foto kabuğu ve tene yansıtılan portre hiçbir karede geri gelmez (tüm modlar, araba futbolu sevincindeki sürücüler dahil). Fotoğrafı olan oyuncu fotoğrafını, ikisi de olmayan üretilmiş yüzünü korur. Penaltı/serbest vuruş koşusunda adım fazı koşulan mesafeyi izler ve stüdyolar 11v11 şablonundaki donmuş hızı taşımaz. Gol sevincinde koşan/yürüyen oyuncular, kaçıran oyuncu, pas isteyen koşucu ve koşan kaleci gerçek yürüyüş katmanını kullanır; diz/göğüs/yan kayış sevinçleri aynen kalır. Sevinç hedefi her zaman golün atıldığı kaledir.

## V300 · Özel LaFAN1 hareket profili

V299 tabanı. 11'e 11, 5'e 5, Japon Kale ve ortak stüdyoların koşu ile denge katmanı, yetkili tarayıcıda LaFAN1 kayıtlarından alınan eğrileri kullanır. Dev Langırt'ta çubuğa göre üst gövde, Aylık'ta takip adımları ve hava hareketi aynı katmanı kullanır. Profil kullanılamadığında standart pozlar kullanılabilir. Kaleci teması, maç verisi ve takımlar mevcut motorlardan gelir. Ortak top motoru artık zemine tam oturmuş toplara da gerçek yüzey direncini uygular. Penaltıda ayak izi gölgelendiricisi karın üstünde uygulanır.

## V299 · Doğrulama

Modlar arası tarayıcı taraması; yeni oyun davranışı yok.

## V298 · Gol kaynakları

Penaltı, serbest vuruş ve aşırtma oranları büyük lig istatistiklerine yaklaştırıldı.

## V297 · Savunma temasları

Ayakta blok müdahale, kayarak müdahale ve omuz omuza yaslanma ayrı pozlardır.

## V296 · Kayarak müdahale

Müdahale eden oyuncu kalçasının üstüne geriye yaslanarak topa yakın bacağıyla kayar.

## V295 · Ortak çim yasası

Tüm futbol modları aynı yuvarlanma, sekme ve yer hava sürtünmesini kullanır.

## V294 · Vuruş yüzü

Temas IK'sı vuruş tekniğine göre ayağı açar (iç ayak) veya içe çevirir (dış ayak); temas noktası korunur.

## V293 · Duruş ayağı kilidi

Motor adım sayısı vermediğinde adımlar gerçek adım uzunluğuyla biriktirilir. Yere basan ayak dünya konumunda kilitlenir ve kalkışta yumuşak bırakılır.

## V292 · 5v5 salınımı ve penaltı yönü

Mocap yürüyüşü varken klip katmanının gövde roll'u bastırılır; bel ve dönüş yatışı ölçülmüş değerlere indirildi. Penaltı atıcısı vuruş tekniğine göre temas öncesi hedefe döner.

## V291 · Haftalık ESPN fikstürleri

Aylık skor servisi belirli HTTP hatalarında ikinci ESPN adresini dener. Aynı doğrulayıcı ve aynı maç kimliği kullanılır. Sürümle gelen kısa, doğrulanmış fikstür kopyası, canlı kaynak kaydı olmayan maçlar için devreye girer. Kopya yeni sonuç üretmez. Beş günlük yayın penceresi ve mevcut tahmin koruması geçerlidir.

## V290 · ESPN kimliği olmayan haftalık fikstürler

Ana stüdyo maç hazırlandığında `SekmeClubRosters.fixtureIds` ile eksik sağlayıcı kimliğini kayıtlı kadro anahtarına çözer. Eşleme, mod geçişine verilen kopyada kullanılır. Fikstür, skor ve kadro verisi kaynağında değişmez.

## V289 · Futbol aksiyonları ve zemin tepkisi

Serbest 11v11, 5v5 ve Japon Kale aynı şut koridoru ve temas geometrisinden yararlanır. Vuruş ve alım pozları kayıtlı temas konumunu kullanır. Serbest 11v11 fizik havası maç üretiminde alınır ve video tarifine yazılır. 5v5 ve Japon Kale hava girdisini mevcut arena motorundan alır. Sekmede dönüşün teğetsel etkisi müsabaka motorlarında etkinleştirildi. LaFAN1 verisi yerel karşılaştırmada kalır.

## V288 · Yerel LaFAN1 hareket karşılaştırması

`tools/mocap/extract-lafan1.py`, Ubisoft'un BVH arşivinden ileri yürüyüş, koşu ve sprint eğrilerini çıkarır. `tools/mocap/local-gait-preview.cjs` yalnızca loopback üzerinden üç önizleme sunar. `/stock/` normal V288, `/lafan1/` ise aynı oyunun üç ileri hareket eğrisini değiştiren yerel profildir. `/mixed/` V288 yürüyüşünü, LaFAN1 koşu ve sprintini kullanır. V288 geçişleri, yan ve geri adımlar, temas IK ve simülasyon motoru iki profilde ortaktır. Bu bir yayın sürümü değildir.

## V288 · Ölçülmüş koşu geçişleri
athlete-motion, mocap-transitions.js (100STYLE StartStop/TR1) tablolarıyla ivme eğimi, kalça alçalması, dönüşte baş önden bakışı ve 3.2 m/s üstü çapraz yan koşu uygular.

## V287 · Kar / video / langırt / araba futbolu / hareket-klip seçimi / fiziksel çerçeve
Kar örtüsü broadcastSurface malzemelerinde yamalı ve miktar ayarlı (snowCoverAmount); top yalnız karda turuncu. Video 1080p60 50 Mbps. Langırtta deadball yalnız 'out'; sıkışmada fiziksel besleme + ayak-aşağı blok. Araba futbolu tohum başına maç karakteri, geri sayımsız başlama, taraftar yatağı. Ayrıntı HANDOFF V287.
Hareket: vuruş başına kickMemo ile destek ayağı kilidi (kayma medyanı .227→.002 m), klip tablosu 42 (yakın kontrol, 45/90° pas, göğüs/diz). Kale çerçevesi 11v11 ve arena (Japon/5v5) motorlarında ball-aero silindiri; direkten/üst direkten gol fiziksel.
## V286 · Langırt tek etiket / sıkışma / gol anı
Langırt: tek isim etiketi; masa eğimi yönlendirmesi + 1 sn altı hapis penceresi + topuk vuruşu; gol fazı 2.8 sn. Deadball 37.7→28.6/90 sn, gol ort. korunur. Sıradaki: V287 kar (tüm modlar), V288 video kalitesi. Rapor research/foosball-v286.
## V285 · Japon Kale gerçek kar / gol bazlı eleme
V284üstüne acil Japon düzeltmesi: timed deadline gol olmadan elemez; default overtime, sınırlı süre tamamlanmıyorsa eksik sonuç. Turuncu kış topunda HUD halka yok. Çokgen kar zemini çim/bıçak/şeritlerin üstünü kaplar; karda pale çizgiler koyu; açıkta eski yüzey geri.6→2tüm aşamalar currentweather kullanır. Hedefli test ve küçükPHP raporu research/japon-snow-v285; V285tam105geneltest iddiası yok.

## V284 · Seçili hava / langırt akışı / ayak basketbolu tribünü
Ortak hava tercihi sayfa kapsamlıdır; açıkça verilen yerel hava değiştirilemez. Eski global kar sızıntısı ve Japonun hazır olduktan sonra tercihi üstüne yazması giderildi. Açık havaya geçiş durmuş ön izlemeyi temizler; fizik tekrar hazırlanır. Kar zemine bağlı, küçük taneli ve yüksek kamerada sis görüşü kapatmaz; kış topu turuncudur. Ayak basketbolunda eşit/ev/deplasman tribünü, doğru takım renk/tepki ve taraftar payına göre ortak tezahürat seviyesi vardır; score/analiz değişmez. Langırt tekrarlayan iki çubuk/uzun temassız topu kısa saat-duran servisle açar. Yeni büyük varlık yok. Son test/teslim bilgisi HANDOFF ve research/weather-crowd-v284 içinde.

## V283 · Langırt skor çeşitliliği ve hızlı/havadaki sıkışma
Fiziksel köşe hedefli şut/rol-nitelik-tohum bazlı kaleci tepkisi ve sınırlı tempo-form varyasyonu; skor kotası/sonuç araması yok. Aynı120denemede0-051→19,3+gol8→42, farklıskor10→21; düşük skorlar korunur. Gerçek lateral erişim,1.4m alanda hızlı titreşme ve havada darhacimde kilitlenme de yakalanır;24akışta en uzun sabithacim.871s. Analiz/kadro/görünüm/final korunur. Hedefli120/24/64/10parity/12kamera/kurulum doğrulaması; tam102genelpaket acil akışta tekrarlanmadı. Base282küçükPHP; ayrıntı HANDOFF/research/foosball-v283.

## V282 · Acil langırt akışı
İki orta saha çubuklu yerleşimde merkez boşluğu7.2→4m; yavaş/erişimsiz canlı top için kısa açık deadball, hizalama/vuruş zamanı ve servis beklemeleri iyileştirildi. Başlamış dönüşler resetle kesilmez. Aynı24senaryoda en uzun erişimsiz bekleme15.68→0.93s; gerçek skor/clock/seed/analiz korunur. Kullanıcının acil talebiyle dar kapsamlı64/24/10parity/12kamera/presentation/installer kontrolleri; tam101suite tekrarlanmadı. V281üzerine küçük PHP; ayrıntı HANDOFF/research/foosball-v282.

## V281 · Langırt taraftar finali ve kısa anlatım
Sunum-only foosball-presentation: kazanan çubuklar topluca360döner, oyuncular kendi taraftarına dönüp ortak sevinç yapar, kamera/oyuncu isimleri ve taraftar etiketi gösterilir. Sonuç3.8s; beraberlikte ilk final karesinde tam kart ve kutlama yok. Gerçek ölçekli bel pivotu şafta bağlı. Topa yakın canlı isimler korunur; isimli Şut/Kurtarış/Blok. Fizik/seed/analiz/süre korunur. V279canlı üzerine V280düzeltmeleri dahil küçük PHP; V280üzerine de doğrulandı. En yeni test/teslim bilgisi HANDOFF ve research/foosball-v281.

## V280 · Dev Langırt görüntü ve akış düzeltmesi
Kesintisiz 30 Hz kamera yolu/60 FPS interpolasyonu; dönen oyuncu kafaları zoomu tetiklemez. Sabit çözünürlük/AA; zemin katmanı ayrılmış, çubuk parlaklığı azaltılmış, top biraz büyütülüp zemine oturtulmuş. Türkçe arena yazısı ve sade HUD. Ortak BallAero üzerinde çok hafif taçlı zemin/yerçekimi ve düşük yuvarlanma direnci; kilitlenmede kısa saat-duran yeniden başlangıç. File arkası düşük sekme+sönüm+görsel esneme, 2.8 saniye gol görünümü. Son test ve kurulum kanıtları en üst HANDOFF/research/foosball-v280. Güncelleme yöntemi AGENTS kalıcı tercihi, üretici araç ve özel kodla küçük PHP olarak sürer.

## V279 · Dev Langırt
Yeni `foosball.html`: ayrı yükseltilmiş masa/stadyum arenasında 11v11. 8 diziliş; kaleci/defans/orta saha/hücum hatları ayrı çubuklar, takımın XI/bench havuzundan konuma göre seçim, karşılıklı oyuncu/numara değişimi, iç saha/deplasman/alternatif forma. 30–300aktif saniye, eşit/ev/deplasman çoğunluklu tribün, açık/yağmur/kar, 3kamera, 2oran, yeni/düzenlenebilir senaryo, 21video hızı/cihaz/ses/yazılım kodlayıcısı. Fun Arena ve haftalık maç sekmesine bağlı; gerçek11v11analiz korunur. Ortak BallAero ve sporcu/yüz/forma/tribün/hava/sevinç/sonuç/video varlıkları; yeni model paketi yok. Son doğrulama/kapsam: en üst HANDOFF ve research/foosball-v279. Küçük PHP üreticisi artık sürüm parametreli; mevcut canlıV278üzerine V279paketi hazırlanır. Main push canlı kurulum değildir.

## V278 · tabela / taraftar / tek dosyalı Hostinger güncellemesi
Araba futbolunda takım adları/skor/logolar bağımsız ölçülü hücrelerdedir; uzun adlar taşmaz, iki oran ve dikey güvenli bandı korunur. Ayak basketbolunda ilerleyen gerçek final reaksiyon saati, yürüyüşten sonra kendi taraftarına dönüş ve ortak sevinç; saha kenarında48takım renkli seyircinin alkış/zıplama/atkı hareketi ve birlikte final kamerası. Atış/analiz/skor aynı. V276/V277üstüne30dosyalık küçük SHA256 özet doğrulamalı PHPkurucu: kanonik üzerine yazma, ön doğrulama, özel yedek/kısmi hata geri dönüşü, başarıda kendini silme. Anahtar yalnız özel sohbettedir. Kanıt ve kurulum: `research/ui-hotfix-v278/README.md`; mainpushcanlı Hostingerkurulumu değildir.

## V277 · Ayak Basketbolu
Yeni footbasket.html: açık hava pota kapışması; takım/serbest oyuncu, taraf başına1–5kişi, düzenlenebilir kişi başı atış/sıra/numara/forma, yakın-uzak/1veya2–3puan, otomatik-aşırtma-ayaküstü, hava/kamera/iki oran/senaryo ve21video hızı. Haftalık maçta yeni sekme aynı kadro/turnuva kimliğini alır; gerçek11v11analiz değişmez. Ortak BallAero/oyuncu ve video sistemleriyle gerçek pano/çember/tam aşağı geçiş, sahte basket/kazanan yok. Seçili kaleci de saha oyuncusu olarak kendi kimliğiyle oynar. Kanıt/sınırlar en üst HANDOFF ve research/footbasket-v277 içindedir.

## V276 · ortak lig/kupa stüdyosunda üç ek spor
Araba futbolu1v1–5v5/30–300aktif sn, ayak tenisi1v1–3v3, penaltılar. Aynı fikstür/tablo/kupa/sezon/kapak/iki oran ve hafta-tur bazında21video hızı yolu. Lig: araba normal sürede beraberlik; ayak tenisi ilk5ve4–4beraberlik; penaltı5’er atış sonrası beraberlik. Eşitlik1puan/gerçek atılan-yenilen. Kupa: gerçek kazanan, ayak tenisinde5–4geçerli; arabada altın gol ve yalnız güvenlik sınırında ortak fiziksel penaltı. Gerçek seçilen oyuncu/forma/kafa ve gerçek şampiyon kutlaması. Korunan gerçek analiz/kadro ve mevcut modlar korunur. Kanıt ve sınırlar en üst HANDOFF / research/competition-sports-v276.

## V275 · Aylık / Headers and Volleys + carball weather
Standalone aylik.html, assets/aylik-engine.js (UMD/rules/shared BallAero), aylik-scene.js (shared actors/heads/kits/animation/weather) and aylik-ui.js (individual selections, configurable months/swaps/elimination, seed, preview and21speeds1–3×1080p60MP4).3–10players; personal months survive role changes; no fabricated champion at a time cap. Linked in home navigation/Fun Arena. This supersedes older “Aylık paused” notes below. Optional shoulder tricks/penalty final/weekly integration remain future work.
Carball has a weather selector; existing crowd reacts throughout actual goal replays and true-winner finale. Shared precipitation GLSL edges are defined; snow gusts/depth/flake variation improved. Existing weather surface/footstep physics, V274 aerials/close cameras and protected prediction data retained. Current evidence/limits in HANDOFF and research/aylik-weather-v275.

## V274 · hava mücadeleleri, takım araçları; Aylık planı
Planlı hava kesişimi, tek pilot/korunan savunma ve gerçek hava hitbox/itki/iniş. Gollerden sonra fiziksel süzülme, donuk saat; doğru santra sıfır hız durumu. Özgün32panelli top ve seçilen gerçek logo/ad/numara baskılı takım coupe'leri; çift turbo/iz. V273yakın kamera/hız/kutlama yüzleri korunur.94/94genel paket + son ilgili/fresh-browser kontrolleri PASS; araştırma ve aşama/sınırlar research/carball-aerial-v274 içinde. Aylık/Headers and Volleys yalnız araştırıldı/planlandı; uygulama başlamadı, ayrı plan research/aylik-plan-v274 içinde.

## V273 · yakın araba futbolu ve net isimler
Kullanıcı V272 genel kadrajını fazla uzak buldu: üç kamera tüm uzak savunmacılar yerine top ve yakın mücadeleyi izler;1v1–5v5 ölçülerine uyarlanır. Önceden hesaplanan yumuşak zaman planı aynı kaydın ön izleme/geri sarma/MP4 yolunda kullanılır. Sürücü isimleri artık27pxkeskin ekran metni; ön izleme1080p. MP4hızı oynatıcının altındaki ayrı görünür kutuda1,0–3,0×/0,1adım ve süreyle gösterilir. Sürüş, saha boyutları, analiz/skor ve gerçek sürücü kutlaması korunur. Kanıt/sınırlar: research/carball-close-v273.

## V272 · araba futbolu ve düzenlenebilir vuruş sıraları
Cloud V271 üzerine: kale ağzında geri/ileri kararsızlığı ve sıkışmayı çözen fiziksel sürüş/çıkış/toparlanma; korunmuş duvar sürüşü ve gerçek gol fiziği. Top+arabaları kadrajda tutan üç kamera, küçük isimler, gerçek ortak futbolcu/forma/kafayla arabadan çıkıp toplu sevinç ve yakın final. Carball1–3×MP4hızı, kontrol kilidi ve yükleme doğrulaması. FK/üst direk/karşı karşıya11kişilik sıra ve penaltı dahil ortak karşılıklı slot değişimi. Osimhen gerçek kafası mevcut ve üst direkte doğrulandı. Maç saati play-only; tekrarda gol anındaki süre ve skor sabit. Test/kapsam/sınırlar research/carball-studios-v272 içinde; main push Hostinger dağıtımı değildir.

## V252 · futnet sayı, görünür penaltı kodu ve yerelleştirme
İlk geçerli alıcı sekmesinden sonra kaçan top artık yanlış aut veya yanlış tarafa puan üretmez. Gerçek ilk aut korunur. Haftalık penaltı üstte düzenlenebilir senaryo kodu/yeni senaryo/analiz düğmelerini gösterir; korunan gerçek maç analizi aynı kalır. Salah ortak render gövdesinde daha ince görünür, kaynak boy/kilo ve3.073kafa hash'i değişmez. Ayak tenisi/bowling sonuçlarında bilinen turnuva adı TR/EN sözlükten gelir, özel ad ve sabit taraf sırası korunur. 79/79tam Node/PHPpaketi PASS, build252filesMatch=true. Tarayıcı/ünite kanıtı ve sınırlamalar research/studio-fixes-v252 içindedir.

## V251 · all-club real heads and verified line stability
3,073real models; +1,992, old1,081binary hashes unchanged. All180installed club rosters/profiles audited; 3857/8140identity records real, first11 1336/1980. Priority66clubs: 1924/2732, first11 661/726. Remaining source/DOB gaps remain explicit and retain own fallback. Birth-day/name/ID guards preserved; Batrakov and three other public free sources supplement RFH. No roster/forecast/physics edits.
Cloud's ≤1m segments/paint height/min-width are preserved; V251 edge/paint filtering passes48subpixel phases. Original white streak is not physically verified on Windows. Full suite and final checks PASS; exact stages and limits in research/heads-v251/README.md. Runtime model bytes 951,342,838; RFH cap800MB and on-demand loading, no raw packs. Aylık remains paused; main push is not deployment.

<!-- END V251 -->
# PROJECT_STATE — next90sim (3D Football Simulation)

## V246 · yıldız kimlikleri ve render uyumluluğu
77/77tam paket,8ana mod×4zaman, son1.066geometri/288boyunpozu ve6RFHparser testi PASS. Kontrollü0.2sn1080p60H.264decode ve build246filesMatch=true. Kaynaklar/raporlar research/pitch-heads-v246.
1.066gerçek kafa (885korundu+181yeni), ek55,589,176byte; toplam402,624,818byte.32kulüp profili:809/984kayıt gerçek kafa; kalan kaynak eksikleri/kimlik çelişkileri research/pitch-heads-v246/profile-coverage.json'da. Dembélé/Dybala ekli; canlı PSG–Roma22ilk11oyuncusu model yükleme kontrolünden geçti. Forma/animasyon/gövde/boyun/ten ortak sistemde; kadro/analiz/fizik değişmedi.
V244desktop özel floating-point MSAA resolve yerine doğrudan single-sample HDR+mevcutSMAA; ters GLSL smoothstep sınırları düzeltildi. Kullanıcı Windows GPU'su fiziksel olarak test edilmedi; SwiftShader'da orijinal beyaz iz önce/sonra üretilemedi. Son test kapsamı ve devam bilgisi en üst HANDOFF/research raporunda. Aylık hâlâ bekliyor, Hostinger'a manuel yükleme yapılmadı.

## V245 · seçici FM27/PES gerçek kafa genişlemesi
885gerçek kafa (332korundu+553yeni), ek158,229,912byte; toplam347,035,642byte. Yalnız seçilen modeller yüklenir. Altı yoğun saç modelinde yüz geometrisi korunarak saç indexleri hafifletildi. Katalog isteği güncel sürüm/no-cache ile doğrulanır; forma/gövde/boyun/ten ve mevcut futbol hareketleri ortaktır.
77/77 tam paket;8mod kamera denetimi; son885geometri/153boyunpozu/kimlik/hash/önbellek kontrolleri ve gerçek yakınplan/mobil profil PASS. Gerçek test kapsamı ve aşamalar research/fm27-v245/README'de; fiziksel Safari/telefon veya tam uzun maç MP4 iddiası yok.
T-400 kaynak eksikleri partial: Batrakov CSV'de yok/ayrı ücretsiz kaynak erişimi engelli; Fábio bütçeyi, Lukeba görsel saç kontrolünü geçmedi. Kendi portreleri korunur. Diğer belirsiz kulüp/isim eşleşmeleri source planında bekler. Aylık T-401 kullanıcı isteğiyle duraklatıldı. Main push Hostinger dağıtımı değildir.

## V244 · genel kamera hareketinde kararlı görüntü
T-399 tamamlandı: sonkamera senkronizasyonu/tile koruması, ekran frekansına göre çim/tribün filtreleme, sabit çim ışığı, sahneye özel desktop MSAA, kontrollü DOF/sharpen, mobil mevcut-pass AA, post tamponlarının tam temizliği, kamera modu önbelleği ve24/20Mbps1080p60/1sn-kesim keyframe.77/77 paket;8ana mod ve3varyant/mobil profil, kontrollü yüzey karşılaştırması ve kısa1080p60MP4 PASS. Kanıtların kapsamı/sınırları research/temporal-v244 ve enüstHANDOFF'ta; fiziksel cihaz/tam maç export iddiası yok.
T-400 eksik FM27/PES kafaları sırada: seçici RFH alımı ve tek pilot doğrulandı, runtime'a yeni kafa eklenmedi. Aylık T-401 duraklatıldı.

## V243 gerçek oyuncu kafaları ve sabit sahne ayrıntısı
- Son doğrulama:8mod×4zaman kararlı oyuncu/forma ve gerçek WebGL bufferı PASS;36kare başlangıç/orta/son hareketli11v11 MP4 yazılım kodlayıcı +ffmpeg decode PASS. Başsız ortamın ilk yerel kodlayıcı timeout'u ve gizli kontrol otomasyon düzeltmesi research/heads-v243 içinde kayıtlıdır.
- 332 kimliği doğrulanmış gerçek 3D kafa ortak Scene/oyuncu sistemine bağlandı. Kaynak ID + ad/alias + doğum tarihi eşleşir; kadro/transfer/analiz değiştirilmez. Eksikte başka futbolcu takılmaz: kendi doğrulanmış fotoğrafı, o da yoksa mevcut genel model korunur. 265 takımın ilk11+yedek kapsaması face-coverage.html sayfasında ayrı gerçek/fotoğraf/genel sayılır; bütün oyuncuların gerçek modeli olduğu iddiası yok.
- Başın yüz/çene/saç geometrisi korunur; yalnız alt boyun gerçek gövde yakasının içine uyar ve neck_01 kemiğini izler. Gövde teni kaynak boyun örneğine uyar. Gerçek takım/kaleci formaları, kramponlar, mevcut futbol hareketleri ve sevinçler aynı sistemdedir. Geç yüklenen gövde/geri sarma/LOD geçişi, altı taraf ve mobil doku sınırı doğrulandı. Kalecinin yüzen dirsek bantları gerçek kol merkezine hizalandı.
- Sahne ilerledikçe kamera mesafesinin aktif oyuncuyu eski basit gövdeye düşürmesi kaldırıldı; yedek değişim oyuncusu da aynı ayrıntıyı korur. Forma yazıları en yakın3oyuncuya göre512↔1024/1536 tekrar boyutlandırılmaz; sahnenin kalite profilinde sabittir. Saha dışı/tribün LOD ve telefonun512doku/güvenli GPU profili korunur. Otomatik video çözünürlük/FPS düşürme eklenmedi.
- Modeller WebP + nicemlenmiş glTF + deterministik gzip ile188,805,730byte; tek model12MB üstünde değil. Gereksiz ham GLB/indirilen arşiv/deneysel bağlı olmayan locomotion JSON'u sürümde yok. 39kullanılmayan tarihî test medyası59,966,567byte + birebir yinelenen tercihli ayak JSON'u8,407,697byte çalışma kopyası/ZIP'ten çıkarıldı. Arşiv görüntülerinin eski commit bağlantıları ve SHA kanıtı tutulur. Git geçmişi silinmez; yeni model varlıkları nedeniyle toplam son kopya yine büyür.
- Öncelik kapsamı (gerçek/kendi fotoğrafı/mevcut genel): GS18/11/0; FB17/8/0; BJK23/4/0; TS7/20/2; Arsenal17/4/0, Liverpool14/9/0, United17/8/0, Chelsea16/5/0. Diğer büyük kulüpler ve mevcut konsept/konuk/efsaneler de manifestte; kullanıcı arayüzü bütün takımları listeler. TS'nin iki eksik genç oyuncusu için genel model kalır.
- Yeni Mixamo/Quaternius locomotion paketi çalışma zamanına eklenmedi; mevcut ortak futbol animasyon otoritesi korunur. Kaynak modellerin kredileri/hashleri ASSET-LICENSES ve head-import içinde; topluluk yüz paketleri CC0 olarak etiketlenmez.
- Doğrulama/örnekler: docs/ai/research/heads-v243/README.md. Kaynak converter ve compressed manifest tarayıcıda tek ortak runtime kullanır; henüz model bulunmayan kimlikler için mevcut oyuncu fotoğrafı geçerlidir. Yeni dış hareket klipleri entegre edilmiş sayılmaz.

> Son güncelleme: **V274** · 2026-11-30 · Codex — araba futbolu ve vuruş sıraları
> Bu dosya projenin “şu anki gerçeği”dir. Mimari ya da durum değiştiğinde güncelle.
> Tarih kuralı: belgelerdeki tarihler o sürümün `main` commit zamanının **UTC** tarihidir (`git log --date=short`).

## V242 bowling maç içi yayın
Labutlara yaklaşırken sabit pin alanı kadrajı; fizik sonuçlarını değiştirmeden kısa yaklaşım/boş kuyruk/özet. Vuruş paneli canlı devrilme ve kesin puan artışı/toplam/strike/spare ayrımını gösterir. Sonuç kartı ve sesler aynı. 12fizik/hash senaryosu ve Chromium1216örnek/9936labut kontrolü, kısa gerçek1080p60AAC MP4 PASS. Genel tam paket73/73 PASS, build242/filesMatch=true. T-394 gerçek kafa pilotu ayrı dalda devam eder, V242'de yayınlanmış değildir.

## V241 küçük sonuç düzeltmesi
5v5 sonuç kartlarında ev/deplasman/galip/mağlup yazıları yok; skor, golcü ve istatistikler ile sabit taraf sırası korunur. T-394 gerçek kafa dönüşümü kullanıcı tarafından onaylandı, kaynak arşiv edinildi; henüz oyuna eklenmiş pilot yok. V241 hedefliUItestleri ve18Chromiumkartı PASS; tam motor temeli V240'tır.

## V240 sonuçlar ve senaryo kodu
- Turnuva/haftalık5v5 sonucu normal11v11 ortak yayın şablonunun kompakt opt-in sürümüdür; lig arka planı/arma, gerçek gol olayları, şut/pas/kurtarış. Normal11v11 düzeni korunur. ResultCard dahil sonuçlarda ev sahibi solda, deplasman sağda; kazanma taraf sırasını değiştirmez.
- Ayak tenisi/bowling/penaltı: boş simülasyon kodu yeni rastgele akış; dolu kod aynı seed ile tekrar. Oyuncu verili DuelAnalysis/haftalık ana analiz ayrı korunur. Başka skor mümkün, zorunlu değil. Oluşan contest ön izleme ve MP4 için sabittir.
- Ücretsiz yüz ve hareket kaynakları araştırıldı; hiçbir paket/model indirilmedi veya uygulanmadı. Kaynak ve kapsama sınırları HANDOFF V240'ta.

- V240 doğrulama: genel71/71 + yeni senaryo birim testi PASS (runner artık72); Chromium18sonuçUIkartı,3modda kod tekrar/yeniakış/temelanaliz ve haftalıkXIile2mod PASS. Build240/filesMatch=true; fiziksel cihaz/Hostinger dağıtımı yok.

## V239 saha görünümü

Ortak çim, ilk kullanıcı referansına yakın daha koyu/canlı yeşil emerald-v239 paletini kullanır. 11v11,5v5/Japon/mini/dev,turnuva,penaltı/FK ve ayak tenisinde aynı PBR/fallback renk ailesi; yakın3Dçim ve biçim şeritleri aynı fazda. Saha çevresi aynı malzemeye bağlıdır. Ayak tenisinde iç alan kullanıcı isteğiyle hafif daha açık yeşil; beyaz çizgiler ve koyu kenar oyun alanını ayırır. Doku ayrıntısı korunur, ekran geneline filtre uygulanmaz. Test sınırları en yeni HANDOFF kaydındadır.

## V238 ses düzeltmesi

Bowlingde sürekli fon, yeni sentetik düdük/kutlama, eklenen kapanış şarkısı ve bitiş düdüğü kaldırıldı. Ön düdük Penaltı Stüdyosu’ndaki mevcut whistleRestart, kapanış mevcut5v5taraftar goal kaydıdır. Labut ve ayak-top kayıtları birebir korunur. Bu düzeltmenin testleri research/bowling-sound-v238 içinde; önceki tam paket V23769/69 temelidir.

## V237 değişikliği

Bowlingde aktif oyuncu ismi gerçek baş konumundan takip edilir; alt panel vuruş/frame, canlı kuka ve hesaplanmış puan/bonusu gösterir. Aktif kulvara göre okunur geniş kamera, fiziksel yüzeyle uyumlu açık oluk,24seyirci, kazananların kısa sevinci ve ortak ön izleme/MP4 ses olayları eklendi. Bowling/ayak tenisi/5v5 ortak sonuç kartı iki tarafı ve gerçek seçili lig logosunu gösterir; yayın kimliği yoksa Next90Sim kullanır. Kanıt/test sınırları en yeni HANDOFF kaydındadır.

## 1. Sürüm

| Alan | Değer |
|---|---|
| Kaynak sürümü | **V271** (`VERSION`; Araba Futbolu modu (carball); V270 karşı karşıya mekanik/kamera ve sıra düzeltmesi; V269 Crossbar Challenge ve Kaleciyle Karşı Karşıya modları, mod etiketi, TR/EN; V268 yayınlanan skor veriye dayalı (sonuç olasılığı + futbol şansı), oynanmamış maç geçişi, 11v11 maç ekranında senaryo menüsü (analiz / istediğim skor / 100.000 simülasyon); V267 serbest 11v11 gerçekçilik (kaleci çıkışı, orta/kafa/vole, geri dönen savunma) ve katalog güç düzeltmesi; V266 gerçek top sektirme ve top sürme; V265 ayak tenisi oyun akışı/kamera, tüm kadro seçimi; V264 ten rengi yeniden örnekleme, sevinç duruşları, hakem eşyaları, tam mod kontrolü; V263 gerçek futbol mocap, V262 duruş/dönüş, V261 kafa yükleme, V260 vücut oranı, lig 2–8) |
| Sonraki geliştirme hedefi | T-328/T-325 fiziksel iPhone doğrulaması; T-317 ve T-312 ayrı açık |
| Devralınan başlangıç | V107 (6 Kasım 2026, ChatGPT/Codex geçmişi — `docs/archive/SURUM-v107.txt`) |
| Yayın | Hostinger statik `public_html` + PHP. Canlı site (https://darkgreen-penguin-901774.hostingersite.com) son salt-okuma kontrolde **build183 / filesMatch=true** (2026-11-15); V187 bu oturumda Hostinger'a dağıtılmadı. PHP8.3.36/cron bilgisi önceki2026-11-09 `durum.php` kaydıdır; cron yeni kontrolde doğrulanmadı. |
| Sürüm doğrulama | `build.php` → `assets/release-v266.json` (sha256 listesi, `tools/make-release.cjs`); `build.php` ve `index.php` build numarası 266 |

## V236 — Futbol bowlingi ve haftalık ikililer
- `bowling.html` (1v1/2v2, kısa4vuruş veya klasik4frame+bonus) ve ayak tenisi aynı footvolley-ui seçim/forma/numara/VideoCore hattındadır. Bowling fizik/venue/audio modülleri, isteğe bağlı yakın boot-detail; mevcut Scene oyuncuları/yüzleri/formaları/topu korunur.
- `duel-analysis` rol/nitelik/reyting teknik profili, varsayılan seçim, eğlence-modeli yüzdeleri ve her iki fiziksel oyun. Ana maçın currentXI/bench/out/fixture seed verisi yeni iki sekmeye taşınır; oyuncu değişimi yeniden analiz/simülasyon. Ana11v11/PHPtahminine yazılmaz.

## V236 — Futbol bowlingi ve haftalık ikililer
- `bowling.html` (1v1/2v2, kısa4vuruş veya klasik4frame+bonus) ve ayak tenisi aynı footvolley-ui seçim/forma/numara/VideoCore hattındadır. Bowling fizik/venue/audio modülleri, isteğe bağlı yakın boot-detail; mevcut Scene oyuncuları/yüzleri/formaları/topu korunur.
- `duel-analysis` rol/nitelik/reyting teknik profili, varsayılan seçim, eğlence-modeli yüzdeleri ve her iki fiziksel oyun. Ana maçın currentXI/bench/out/fixture seed verisi yeni iki sekmeye taşınır; oyuncu değişimi yeniden analiz/simülasyon. Ana11v11/PHPtahminine yazılmaz.

## V190 — Turnuva Stüdyosu Japon Kale
- competition field 'japon': planJapon/japonStandings/japonOrder/japonSides; lig points modu, kupa eleme modu (S1,S2,F1 dörtlü). Renderer ensureJapon (Japon sahnesi/kamerası), broadcast japonHud/japonCard/japonFixtures/japonBracket. Seremoni 3D yok; şampiyon kartı.

## V189 — arena aksiyonu ve turnuva gol kartı
- arenaDecision (yalnız layout'lu arena) şut/ileri pas/sürme ağırlıkları; japon-engine koşarak pas, openTouch, coverFor, hız/ivme; japon-tactics ileri forvet hattı. competition-renderer 5v5 golcü kartı (goalCard verisi, santraya kadar).

## V188 — turnuva yüzleri/şablon kimliği/video hızı
- player-faces kaynak ID (sideN öneki) + rosterFor; competition-renderer sceneFixture/sceneImages ile 11v11 3D pano/seremoni seçilen şablonu (yoksa Next90Sim) taşır.
- competition-ui 1.0–3.0x dışa aktarma hızı (zaman ölçekli çizim + ses olayları).
- OpenFootball.outerNet: ıskalanan/ölü top dış fileden kaleye giremez (shot + Boundary.bake).
- 5v5 arena V187 ile aynı (kullanıcı isteği). coach-overrides.json canlı koç geçersiz kılma (FB: Emre Belözoğlu). possession-engine shield yalnız öndeki baskıcıya. tests/v188-fixes.cjs.

## V187 — turnuva ve kutlama formaları
- Turnuva studio-ID'leri manifestte gerçek kulüpID'sini bulamıyordu;11v11ham Conceptpayload da forma seçimi yapılmadan Match.create'a gidiyordu. matchAppearance mevcut kimliği/analizi koruyup kitCatalogId ile ortak Catalog.pair seçimini yapar. Önceden kaydedilmiş analysisPayload da salt görünüm olarak yükseltilir.
- Saha ve kaleci atlasları normal11v11ile eşit. SahnekitInfo üzerinden başarısız gerçekasset yüklemesi turnuvada sessiz düzrenkvideo yerine yeniden deneme hatası verir.
- Önceki fotoğrafta pembe nesneler keeper-glove-l/r ve kaleci el materyalleriydi: Ederson+TarıkÇetin; sahaoyuncusu ellerinde pembe malzeme yok. Normal11v11eldivenleri ve kimlikten seçilen mevcut renk korunur; doğrulanmış gerçek eldiven markası/rengi iddiası değildir.
- Yeni görüntülerde1024px kaynak atlasları ilk11+yedeklere uygulanır; orijinalHDvarlıklar yeniden sıkıştırılmaz. Fizik/skor/olaylar korunur.

## V186 — iPhone hazırlama belleği
- iOS native kodlayıcı2snblok,tekcanlıencoder/queue1; aynıMP4/ses/globaltimestamp. Desktop yol korunur. Yazılımda RGBA readback ardışık.
- mobileExport profili bütünmodlarda,512sabitforma,lowyakıncrowd,gölgesiz;1080p60hedef ve tümkoltuklar korunur. PK/FK hazırvideo preloadnone.
-57/57regresyonPASS. Gerçek Chromium iki1080p60/AAC4.1sn örnek3encoder/246frame tamdecodehatasız. AltıUIakışında kısaMP4/HTTPindirme/sayfada kalma/releasePASS. FizikselSafari veya tamuzunvideo testi değildir. T-328kısmi, T-325cihazdoğrulaması açık.

## V185 — güvenli normal kamera ve tam kadro seremoni

- 11v11 kupa/lig normal Scene kamera/smoothing ile birebir; Arena.fit sonrası normal kamerayı bozma kaldırıldı. Özgün GS–FB/seed184 karesinde eski kamera y25.73'e çıkıp `open-pitch-canopy` içine giriyordu. Yeni normal sınır y≤22 ve tribün görünümü aynı karede doğrulandı. Ek seremoni fit'i ortak constrainCamera ile güvenli; gizli topa dönmez.
- Lig madalyaları ve kupa kutlaması şampiyonun stadyum kimliği/tek taraftar; kupa madalyaları aynı final sahası/50–50. Gümüş madalyalar önce, altın sonra; kupa bölümünde yalnız şampiyonunXI ve mevcut yedek/koç/iki genel teknik personeli. Kazanan taraf değişse de kimlikler korunur.
- 24sn11v11kutlama: orta saha ilk kupa→taraftara geçiş→ikinci kupa/coşku. Kupa yürüyüşte ellerde, tam kaldırmada baş üstünde; yedekler/personel altın madalyalı. Aynı gerçek oyuncu iki kez eklenmez. Beşli modların mevcut akışı korunur.
- Sezon kapağı ayrı opt-in, varsayılanHayır; yalnız sezon geçmişi açıkken Sezon1/Season1 uygun üst başlıkta. Aynı kapak ilk video karesidir; mevcut sezon panoları ve Avrupa sırası opt-in'i bağımsızdır.
-56zorunlu kontrol +son değişen alan testleri; gerçek render 12normal kamera, özgün gri bant önce/sonra, iki format×iki oran×altı seremoni anı; aktör/misafir projeksiyonu, sayılar/kimlikler/medalyalar/tribün dağılımı doğrulanır. Kanıt en üst HANDOFF/validation-v185. Fiziksel iPhone ve yeni tam uzun MP4 bu bölümde test edilmedi. T-328 ardından ele alınacak.

## V184 — kapak/şablon, üst normal yayın ve küçük saha güvenliği

- Kapak ve ilk video kartı aynı kaynaktan: dinamik2–6/8takım, ayrı güvenli metin sütunu, seçilen yayın şablonunun gerçek HD logosu ve TR/EN adı. Lig alt bandında UCL/UEL/UECL orijinal logoları. Kapak/video açılışındaki sıra yazıları opsiyonel, varsayılanHayır; Evet ise kullanıcı tarafından seçilmiş sıralar gösterilir. Puan tablosu işaretleri ayrı korunur. Kupa ayrı eleme dili kullanır; otomatik Avrupa katılımı üretmez. Dikey kimlik bandı x56–884, y252–1510.
- 11v11 kupa/lig aynı normal Shared.render/Scene.overlay yoluna döndü; skorboard üstte. 5v5/penaltı alt güvenli HUD korunur. Turnuvada kale seçimi4.4/5/6m; kaydedilen değer fizik ve sahneye birlikte taşınır, standart5m korunur.
- Ortak arena: kaleciye güvenli yan geri pas, ulaşılabilirlik/alan filtresi, duvar pası olmadan gerçek gözlenen topa karşılama. Kendi oyuncusuna destek açısı kaleci kurtarışı değildir. Yeni sahiplik eski destek yönünü temizler, kontrollü dokunuş daha az topu açar, kuru zemin1.9m/s² temel yuvarlanma direnci kullanır. Normal11v11 fizik/tahmin ve gerçek gol koşulu değişmez.
- Son kısmi20Hz aralıkta kurtarış/alış olsa da son tekrar karesi yazılır. Elenen oyuncuların active bayrağı saha küçülmeden önce takım kaydıyla eşitlenir. İki taraf ve çok kale, santra/süre/eleme kuralları korunur; T-312 kalan eski işler bu değişiklikle tamamlanmış sayılmaz.
- Karşılaştırma:32eşleştirilmiş60sn5v5 (64simülasyon), V183'te13geri pas kaynaklı kendi kalesine gol → yeni örneklerde0; şut149→165, pas782→842, loose-ball64→18. Bu örneklemde iyileşmedir; bütün rastgele maçlarda sıfır kendi golü veya gerçek tracking kalibrasyonu iddiası değildir. Kalıcı kanıt validation-v184 ve en üst HANDOFF.

## V183 — iPhone indirme

- Core: OPFS worker sync fallback,32MiBRAMtavanı,1080p60; tek release callback mux/decode öncesinde. iOS sahneleri balanced/compact ve sonunda bırakılır. Desktop çıktısı korunur.
- Ortak HTTP teslim bütün modlara ve season/swap'a bağlı. localStorage hazır linkler; sessionStorage son doğrulanmış OPFS dosyasının tekrar-aktarımı için tek sekmeli geçici metadata/token. Link için yeniden render gerekmez. Pending kayıt bitmemiş render checkpoint'i değildir.
-53regresyon ve hedefli son kontroller;70MBtamdosya kes/reload/devam/birebirSHA, sekiz kısa UI çıktı yolu ve iki gerçek maç sahnesi geçişi PASS. FizikseliPhone13/tam çokdakikalı yeni render doğrulanmadı. Kanıt en üst HANDOFF/validation-v183.

## V182 — kupa geçmişi/Avrupa sıraları ve temas dışında önceki karlı zemin

- Yeni metalik vektör kupa ve şampiyon kartı; sezon açılış/kapanışında aynı doğru geçmiş verileri. Sıralama logoları1500px kaynaktan doğrudan, daha büyük; üç kupa/sıra açıklama kartı. Uzun isimler istatistikle çakışmaz. Koyu başlıkta açık logo; ayar panelinde önizleme.
- Beyaz kar kaplama düzlemi kaldırıldı. Eski hava/zemin shader görünümü temas dışında aynıdır; krampon/vuruş/kayma maskesi yalnız temas yerinde orijinal çimi açar. Materyal uniformları weather döngüsünde güvenle yenilenir. PK/FK dışına kar örtüsü eklenmez.
-52zorunlu test ve hedefli shader/font düzeltmesi testleri PASS. Gerçek üretim fotoğrafları,yeni görsel kontroller (8sezon+14tasarım+8PK/FK ayrı gruplar), iki kısa sesli MP4; ayrıntılar en üst HANDOFF ve validation-v182. Tam uzun video hâlâ T-317.

## V181 — sezon geçmişi, esnek lig ve stüdyo zemin tepkisi

- Sezon geçmişi varsayılan kapalı. Açılırsa sezon1–20, takımın önceki şampiyonlukları0–20 elle seçilir. Yalnız açılış/kapanış7sn kartları; orta bölümde gösterilmez. Sıfırda kupaikonu yok. Final gerçek şampiyona bir ekler, kaynak girişleri değiştirmez; geri sarma/iki oran export sayıyı yeniden artırmaz. Bir sezonun sonu otomatik kaydedilen çok sezonlu veritabanı değildir; sonraki videonun geçmişini kullanıcı girer. Dosyalarda S02 gibi sezon etiketi vardır.
- Lig2–6 takım tek devre, n(n−1)/2maç; tek sayıda bay. Kupa8/7maç. Tüm12 mevcut broadcast themes + none. Shared Broadcast live/panel kodu, yerel gerçek logo dosyaları; 11v11 pregame/halftime/finished aynı yayın renderer'ı. Küçük saha pregame5kişilik seçilen liste; sonuç şut/pas/kurtarış gerçek olaylardan, uydurma possession/xG yok. Fixtures6şarlı sayfalanır; uzun tabloların açılış/final/hafta kart süresi uzar.
- League-only her sıra none/UCL/UEL/UECL; marker/logo/renk **rank** bazlı, takım kimliğine sabitlenmez. Fikstürde yok. Otomatik Avrupa turnuvası oluşturmaz, yalnız kullanıcının belirlediği sıralama görselleştirmesidir. None seçeneği özgün Next90Sim görünümünü korur.
- TR/EN yeni UI ve sezon başlıkları, seçenekler, link, seedplaceholder, video bölümleri kontrol edilir. Kulüp/oyuncu özeladları çevrilmez.
- Kaleci: fiziksel smother temasından önce diz/gövde eğilmesi, iki el IK, düşük tutuş noktasından1sn içinde göğse doğru kaldırma. PK/FK aynı Motion.keeperGather; diveRootLift eklenmez, kramponlar yere sabitlenir. Sonuç, şut fiziği ve temas anı korunur; top tutuş sonrası sürekli hareketle taşınır.
- `studio-ground.js`: yalnız PK/FK, opsiyon bayrağı ve ince surfaceSample callback. Her vuruş60Hz sabit gait/rol/konum örneklerinden temas izleri, havadaki ayaklar hariç; cache ençok bir vuruş. Canvas kar maskesinde krampon/çivi/kayma izleri alttaki çimi açar; bounded256kar/yağmur parçacığı, temas yaşıyla analitik uçuş. İleri/geri arama/FPS/kamera aynı iz kaydını verir. Zemine tam sıvı/kar deformasyon fiziği eklenmedi; görsel temas tepkisidir ve gol fiziğini değiştirmez. Yeni texture/mocap/veriseti yok. `japonSides` açıkça hariç; 11v11/Japon/5v5'e kar örtüsü eklenmez.
- Açık kalması gerekenler: T-317tamçokdakikalı1080p60export gerçekGPU/Hostinger testi; T-312diğer eski futbol/VAR/eleme düzeltmeleri ayrı WIPf3aa2a4, bu committe topluca tamamlanmış sayılmaz. Main push Hostinger dağıtımı değildir.

- Doğrulama:52zorunlu regresyon ve son hedefli poz/yayın testleri PASS;35gerçek lig maçı,36yayın karesi; iki oranda sezon ve şablonlu maç kısaH264/AACMP4nativeindirme/ses PASS. Kalıcı raporlar: `docs/ai/validation-v181/`. Tam çokdakikalı video T-317açık.

## V180 — turnuvada aksiyondaki oyuncu ismi; Orkun Beşiktaş havuzunda

- `competition-labels.js`: yalnız topu taşıyan/karşılayan/vuran veya kurtaran oyuncu. NormalortakPlayerLabel.select ve arenanınseçimkuralları; girişte topluisim ve seremonide kalıcıisim yok. Tümkameralar ve iki oran; aynıdraw önizleme/MP4. Gerçekheadanchor, HUD/Shorts/Reels güvenli alan.
- Beşiktaş1895oyuncuhavuzuna OrkunKökçü272700,10numara,CM eklendi; eskiXI aynı, seçilebilir5veXI. Varolan yüzprofili korunur; resmîBJKmembershipkanıtı oyuncuda. Altırosterclient?v180; turnuva/JaponHTMLnocache.
- Test/kanıt ve kalanlar:enüstHANDOFF. T-317tamuzunvideo ve T-312diğerfutbolWIPayrı açık; bu isim/kadro düzeltmesi onları tamamlamaz.

## V179 — web Turnuva Stüdyosu

- `competition.html`, ana menüde Turnuva Stüdyosu.8takım/7maç kupa;4takım/6maç/3hafta lig. Mevcut5v5ve11v11analiz motorları; elle5/XIveformasyon, tohum, kamera, süre.
- Aynı turnuvadan16:9/9:16,1080p60sesliMP4 ayrı indirmeler. İlk kapak, maç/hafta/tur araları, tablo/ağaç ve fizikselmadalya/kupa seremonisi. KapakPNGve herhangi karePNG ayrıca indirilebilir.
- Lig sırası FIFA2022grup kriterleri(D-046); kupa beraberliğinde yalnız seçilen kadroyla ortak fiziksel penaltılar. Gelecek sonuçlar ara ekranlara sızmaz. Kadrolar mevcutkaynak; kataloğun güç öncülleri gerçekölçüm değildir.
- Tekdünya/tekreplaycache; asenkron sahne yükleme offline videozamanını uzatmaz. Büyük tarihîveri indirmesi veya Windowsservisi gerekmez.
- Test/dışaaktarma kapsamı: `research/COMPETITION-V179.md`. Tam çokdakikalı1080pvideo hedefcihazda ayrıca test edilmeli; kısa alıntıyı tamvideo gibi sunmayın. Hostinger'a dağıtılmadı. T-312eskiWIPayrı açık.

## V178 — daha çok ve farklı bölgelerden şut; penaltı gol tutarlılığı

- Japon Kale/5v5 varsayılan yüksek aksiyon: ileri/ara pas, destek, karar ve sınırlı koşu temposu; açık koridorda orta/uzak/yakın şut tercihleri. Oyuncuları kale önüne yığma veya her şutu gole dönüştürme yok. 11v11 tahmin/analiz korunur. API `actionIntensity=0` A/B içindir.
- 32 eşleştirme / 64 gerçek simülasyonda şut 5.94→7.59, uzak şut 1.38→2.59, kurtarış 3.63→4.59; gol ortalaması 1.69→1.69. Her modda gol/direk artışı iddiası yok. [Aksiyon kaydı](research/ARENA-ACTION-V178.md).
- T-312'nin **penaltı çizgi/sonuç alt işi tamamlandı**: planlanan süre yerine gerçek tam-top çizgi geçişi, direk ve sektirme sonrası fiziksel devam. Eski 39 çelişki yeniden üretildi; yeni 1.084 doğal vuruşta 0. [Penaltı kaydı](research/PENALTY-GOAL-V178.md).
- V177 Touchline güvenli kamera korunur. Son kaynakta iki mod ve iki video oranı gerçek WebGL görüntüleri geçti. İki 4 sn / 1080×1920 / 60 FPS / H.264 klip kodlama/dekod kontrolünü geçti. **Electron native indirme olayı testleri başarısız (T-315)**; üretilen dosyalar geçici File System'den korundu. Bunu Hostinger tarayıcısında başarılı indirme testi diye sunma.
- T-312'nin kaleci el/ayak animasyonu, gelişmiş güvenli arena dağıtımı/alım/zemin, VAR değişikliği ve uzatmasız seçilen süre/limit içinde elemesi halen açık. Kaynak `agent/codex/web-football-v177` @f3aa2a4; bütünü main'e alınmadı. V178 ile kontrollü birleştir; kamera ve penaltı sonucu zaten yeni kaynakta.
- Nihai kaynakta 45 quick regresyon ve ayrı engine-test (500 penaltı serisi/18 normal maç) geçti: toplam 46 kontrol. İsteğe bağlı native indirme testi ayrı başarısız/açık kaldı (T-315).
- Canlı son kontrol V176/filesMatch=true. V178 kaynak/paket teslimi canlı Hostinger yüklemesi değildir. Nihai kayıt: [46 kontrol](research/v178-arena-action/verified-checks-46.json).

## V177 — Touchline kamera; diğer futbol düzeltmeleri ayrı açık iş

- Japon Kale ve5v5'te Touchline eğik ekseni korunur. Bütün canlı kalelerin ağız/arka ağ/taban/üst köşeleri güvenli aksiyon alanına alınır. Yakın kale skor panelinin altında kalmaz; HUD mevcutReels/Shorts bandında kalır. Aynı draw yolu önizleme/MP4/geri sarma için kullanılır.
- Tam44/44testPASS. Yeni test1210kare/38720kale köşesi; gerçekWebGL2/4takım×iki oran. Komut/kanıt: [TOUCHLINE-V177](research/TOUCHLINE-V177.md).
- **T-312 tamamlanmadı ve bu sürüme alınmadı:** penaltı sonucu/el–ayak,11v11 ilerleme, arena alım/kaleci dağıtımı, VAR değişiklik ve seçilen60/75/90içinde limit korunarak eleme. Kaynak taslağı `agent/codex/web-football-v177` @f3aa2a4; başarısız aday üretimi ve testler HANDOFF'ta. Kullanıcı uzatmayı reddetti(D-042); V176yayındaki uzatma davranışı yeni isteği karşılamış sayılmaz.
- Kullanıcının son ilavesi T-314: arena/5v5yüksek doğal aksiyon; gol/direk/kurtarış kotası yok,11v11analizi ayrı. V178geliştirmesi başladı; bitmiş sayılmaz.

## V176 — son web düzeltmeleri

- Penaltı boyası derinlik çakışmasına karşı ayrıldı. Gol sonrası gerçek varış hızı ve ortak esnek file; gerçek top yüküyle devam eden görsel cep. Torreira ile gerçek tarayıcı kareleri kontrol edildi.
- Açık kale fırsatında anlamsız taşıma/geri dönme adayları elenir; fiziksel bitiriş veya daha iyi pas kalır. Analiz gol defteri korunur; kullanıcıdaki Arjantin–Uruguay videosu/seed'i verilmediği için birebir izlenmiş sayılmaz.
- Arena kuru çim direnci, sönümlü parry ve daha kararlı kale seçimi; kaleci geri/yavaş pası ayakla kontrol edip dağıtır, takım arkadaşı top sürerken önüne çıkmaz. Ulaşılamayan durmuş topta sahte sahiplik düşer. Seed1015'teki uzun kontrol takılması yeniden üretildi ve düzeltildi.
- 60/75/90 sn çok kaleli elemede normal süre sonrası tek golle eleme uzatması, tur sayaçlarını sıfırlama ve gerçek golle tek kazanan. Puan/5v5 beraberliği ve30/45 sn kısa eleme davranışı korunur. Videonun gerçek uzatma süresi de uzar; sonuç zorlanmaz.
- Yayındaki aksiyon/eleme/tur bilgi başlıkları ve gereksiz stüdyo yardım/notları kaldırıldı. Arena normal saha yeşiline yaklaştırıldı; taraftar/forma paleti değişmedi.
- Tam43/43 test PASS; son mekanik düzeltme ardından arena testleri ayrıca PASS. 100 farklı60/90 sn eleme örneği gerçek gollerle tek kazanana ulaştı. Fiziksel telefon/GPU veya tam yeni maç MP4 testi bu sürümde tekrarlanmadı. Ayrıntı: [V176 kayıt](research/FIXES-V176.md).
- Son canlı kontrol: build175/filesMatch=true. V176 kaynak ve Hostinger güncelleme paketi hazırlanmıştır; bu oturumda canlı dağıtım yapılmazsa yapılmış sayılmaz.

## V175 — gerçek durum ve devam noktası

- Japon Kale ve küçük saha: gol sonrası maç saati gerçek restart'a kadar durur. `gameDuration` seçili oyun süresidir; `liveDuration`/video daha uzundur. Erken eleme finalinde kalan süre sıfırlanmaz. Gerçek golcü adı/mevcut doğrulanmış fotoğrafı/gerçek takım arması güvenli yayın bandındadır; serbest oyuncu grubuna forma kulübünden takım arması uydurulmaz.
- Ortak karakter/karar/uygulama çekirdeği, bağımsız seed akışları, blok/markaj/geçiş hedefleri, denge/atalet ve fiziksel kaleci sektirmesi. Stüdyolarda doğal P/FK tercihleri; sonuç/komik hata kotası yok.
- Normal maçta analiz modu korunur; ayrıca **30/60/90 saniyelik kompakt serbest11v11** seçilebilir. Bu tam90dakikalık model değildir. İsteğe bağlı ilginç olay özetinde resim/ses/anlatım/SRT aynı kesilmiş zaman çizelgesini kullanır.
- Tam42/42Node/PHP testi geçti; son pas nişanı/son saat değişikliğine hedefli arena/saat/teamwork/anlatım testleri ayrıca geçti. Deneylerin sınırı ve komutlar: [V175 doğrulama](research/VALIDATION-V175.md).
- Aynı koşullarda100eski+100yeni arena: tohumlar farklı olay/konum izleri üretiyor; eski sürüm de bu özelliğe sahip. Pas sayıları arttı, basit3snalım oranları düştü; kalabalıklaşma iki modda iyileşti, ikisinde kötüleşti. Tüm alanlarda üstünlük kanıtlandı **denmez**. Parametre kalibrasyonu açık.
- [Sekiz aşamalı kayıt](EMERGENT-FOOTBALL-PLAN.md): tamrig retarget, kapsamlı duran top/paslıFK, yeni saha2v2/3v3seçimi, tam90dkserbest akış ve geniş kalibrasyon açık. C++ motorun bütününün JS'e taşındığı iddia edilmez. Windows CI/paket ve fiziksel cihaz/GPU kanıtları ayrı tutulur.

## V174 — tam süreli sesli video / son durum

- NativeAACyoksa tembel yerel yazılımAAC; açık nativeAACrecorderSafari yolu korunur. İstenen ses yok/yanlış/kısaysa başarı yerine hata. Lisans/kaynak notları vendorveASSET-LICENSES'ta; medya dış servise gönderilmez.
- Hafif uyumluluk yolunda ağır gölge bütçesi kapatıldı; normal highgrafik, saha/forma/model ve1080p60çıktı korunur.
- Tam37/37Node/PHPpaketi PASS; son recorderguard/gölge değişikliklerine ayrıca hedefliPASS. GerçekAACentegrasyonu1sn1080p60+48kHzPASS.
- Tam5v5maç:30snoyun+4,5snsonuç,2070gerçek1080×1920/60FPSkare ve34,517333snAACses;69.507.448bayt. UIiptal/yeniden hazırlama, gerçekindirme, dörtarama ve1xhız/sesaçık/endedPASS; JSerror0. ffmpeg tümkare/sesdecodehatasız, maxses−7,7dB. Electron indirme harnessi düzeltildi; teslim/oynatma aynıSHA-256dosyasından devam ettirildi, yeniden render/sesekleme yok.
- T-292/T-293done; T-290yalnız fiziksel Windows/iPhone/Android doğrulaması bakımındanpartial. Linux/Chromium/Mesa veAndroidUAemülasyonu gerçekcihaz değildir. [Rapor](research/FULL-VIDEO-TEST-V174.md) / [makine kanıtı](research/v174-full-video-validation.json). Önceki76,9snpenaltı denemesi tarihsel olarak tamamlanmadı; eski rapor korunur.
- Beş aşamada yerel kod/test çalışması bitti; cihaz matrisi açık. AIoyun kararları vePHPveri akışı değişmedi. Hostinger/Windowsinstaller dağıtımı yapılmadı. Sonraki hedefV175/T-291vefizikselcihazlar.

## V173 — beş aşamalı planın durumu

- Kalıcı devir: [FOOTBALL-ROADMAP.md](FOOTBALL-ROADMAP.md); T-286…T-289kodları tamamlandı. T-290yerel tam süreli sesli1080p doğrulaması V174’te tamamlandı; fiziksel Windows/telefon kontrolü açık. Cihaz matrisinin bütünü done değildir.
- Gerçek dondurulmuş vuruş/alım noktası ve doğru aktif ayakla IK; uzaklaşan topu kovalamama, root/top değişmezliği. Grounded kalecide tek yükselme ve sınırlı gövde uzanması; mevcut klip root'u korunur. Mevcut authored normal sekanslarda gerçek nokta yoksa eski animasyon devam eder.
- Ortak `football-intelligence`: gerçek son pasa bağlı verkaç/üçüncü oyuncu; normal collective ve arena takım planı. Arena desteği5Hzortak açı dağılımı, top kaybında örtü, topa katılmayan rakipte sektör koruma. Alıcı ball-aero kısa tahminiyle yavaşlayan topa buluşmaya gider.
- Takım kimliğinden4sentetik profil: balanced/combination/vertical/wide. Genişlik/destek temposu/karar sabrı/pas ilerleme ağırlığı değişir. Açık taktikler öncelikli, `verified:false`; gerçek kulüp taktiği veya FM özel motoru iddiası yok.
- V172→V173sabit6taraf örneği: alım15→26, yakın çift/kare1.715→1.403, ortalama pas riski.155→.131. 5v5/3taraf bazı risk/yakınlık ölçüleri arttı; T-291açık. Tam sonuç [araştırma raporunda](research/COORDINATED-FOOTBALL-V173.md).
- Tam36Node/PHP regresyonu PASS; son stil girdi koruması/aktif alım ayağı hedefli testleri ek tekrar PASS. Chromium/SwiftShader normal/P/FK/2/3/6arena JS hatasız. Bu donanım performans veya canlı sağlayıcı doğrulaması değildir.
- Yerel video:51.4snileri/geri zaman çizelgesi ve iptal/yeniden üretim PASS;0.3snsessiz1080p60gerçek klip WebCodecs/software yollarında H.264/18ayrı kare olarak ffprobe+ffmpeg ile doğrulandı. Tam süreli sesli maç/gerçek cihaz kanıtı değildir. [Video kaydı](research/v173-video-validation.json).
- Saha/forma/model/lig/PHP veri akışı ve normal goalLedger sözleşmesi korunur. Canlı Hostinger dağıtımı yapılmadı. V174devri: T-290cihaz/tam sesli video + T-291risk ölçümleri.

## V172 — ortak zekâ ve eleme sahası

- `football-intelligence.js`: hız/ivme/yön üzerinden yetişme süresi, top ve rakibin yetişme yarışından pas riski, güvenli destek açısı, pres devri, tekil koşucu markajı, gözleme dayalı kaleci. Normal11v11 (bülten/sezon/konsept aynı motor),5v5,Japon Kale,penaltı veFK bağlandı. League-Soccer yaklaşımından özgün JavaScript uyarlaması; C++ motorunun tamamı/WASM aktarımı değildir. Apache-2.0 lisansı `assets/vendor/league-soccer/LICENSE` içinde.
- Normal maçın hedef skor/goalLedger sözleşmesi ve V171 tempo/oyun değiştirmesi korunur. Arena pası hazırlık sonrasında tekrar kontrol edilir. Penaltıda önceden örneklenen sonuç yalnız vuruş adayıdır: kaleci bu sonucu okuyamaz, gerçek el teması sonucu değiştirir. Aynı eski tohumun skoru bu nedenle değişebilir. FK'de kalecinin fiziksel hareket izi ve görünen konumu aynı kayıttır.
- Japon Kale eleme: gol molası bitince6→5→4→3→2, kalan takım sayısının **mevcut standart** saha geometri/ölçüleri kullanılır. Dört→üçte üçgen, üç→ikide28×18m dikdörtgen (varsayılan5m kale) olur. Alanı yalnız bir ölçekle küçültmek değildir. Zemin/çizgiler/panolar/tribünler/kaleler/kamera birlikte değişir; asıl takım/forma/oyuncu kimliği korunur. İki takımlı eleme finali mevcut üçerli ekiplerle devam eder,5v5 kadroya dönüşmez. Bir kazanan kalınca son iki kaleli saha korunur. Puan modu değişmez.
- `contest.layout/goals` başlangıç düzeni; `contest.stages` kayıtlı turlar; **anlık** `sample(t).layout/goals/stage` fizik ve yayın gerçeğidir. Yeni geometriye geçiş ortak top düşüşünde kayıtlı kesmedir; eski/yeni sahalar arasında top/oyuncu enterpolasyonu yapılmaz. Önizleme, geri sarma ve MP4 aynı sample/draw yolunu kullanır. Arena değişiminde yerel geometri dispose edilir, ortak model/doku serbest bırakılmaz.
- Saha/forma/yüz/oyuncu modeli varlıkları, lig arayüzleri, PHP veri/bülten/cron akışı değiştirilmedi. Canlı Hostinger dağıtımı bu çalışma kapsamında yapılmadı.
- Doğrulama: tam Node/PHP paketi **34/34 PASS**, 2.395kamera karesi, tarayıcıda normal/penaltı/FK/2/3/6taraf ve elemede4→3→2→4geri sarma, doğru kale/tribün kimlikleri ve JS hata yok. `php build.php`:172,filesMatch=true.
- Tekrarlanabilir ölçüm ve uygulama sınırları: [SHARED-INTELLIGENCE-V172.md](research/SHARED-INTELLIGENCE-V172.md). Yazılımsal Chromium görüntü testi gerçek telefon/GPU performans veya yeni MP4 dışa aktarım testi değildir.

## 2. Giriş sayfaları ve durumları

| Sayfa | Amaç | Durum |
|---|---|---|
| `index.html` / `index.php` | Maç merkezi: bülten, normal 11’e 11 maç, sezon, konsept maçlar, video indirme | Çalışıyor (V107 davranışı korunur; V108’de savunma blok modeli iyileştirildi) |
| `penalty.html` | Penaltı Stüdyosu: takım serisi veya oyuncu düellosu, MP4 | Çalışıyor; V108’de ayarlar numaralı adımlara ayrıldı, panolar next90sim markası |
| `freekick.html` | **Serbest Vuruş Stüdyosu (V108 yeni)**: takım vs takım / oyuncu düellosu, baraj, kaleci, falso fiziği, ağır çekim tekrar, MP4 | Çalışıyor (Chromium/SwiftShader ile doğrulandı) |
| `football-lab.html` | Atak önizleme laboratuvarı | V107 hâli |
| `face-coverage.html` | Yüz kapsamı denetimi | V107 hâli |
| `next90sim-vNN.html`, `penalty-vNN.html` | Eski sürüm adresleri | Dosyalar silindi, `.htaccess` 301 ile kanonik sayfaya yönlendirir |

## 3. Mimari (katmanlar)

```
Veri          club-rosters-v75.json · catalog.js · bulletin-data.js · penalty-guests.json (100 yıldız/ikon)
              penalty-national-kits.json · national-keepers.json · kits/** · faces/** · concept/teams.js
Simülasyon    match.js (maç zaman çizelgesi, “chance” tabanlı) ← possession-engine.js, collective-play.js,
              team-organization.js, transition-play.js, loose-play.js, football-ai.js, openengine-adapter.js,
              formation-coordinator.js, steering.js, player-motion.js, football-intent.js
              penalty-engine.js (penaltı serisi)  ·  freekick-engine.js (serbest vuruş serisi, V108)
Top fiziği    football-physics.js (120 Hz, maç şutları) · open-football-adapter.js (pas uçuşu, file, blok)
              ball-aero.js (V108: sürükleme krizi, Magnus falso/topspin, knuckleball, direk, nişan çözücü)
Sunum/3D      scene.js (Three.js sahne; options: penaltyStudio / freeKickStudio / brandBoards)
              character-system.js, fullbody-runtime.js, athlete-motion.js, football-animation.js,
              football-clips.js, celebration-clips.js, player-faces.js, kit-runtime.js, jersey-print.js,
              stadium-*.js, crowd-*.js, pitch-detail.js, broadcast*.js, camera-stabilizer.js
Stüdyo UI     app.js (maç merkezi) · penalty-ui.js · freekick-ui.js (V108) · penalty-presentation.js (ortak
              sahne koordinatları, kazanan kamerası)
Video         video-core.js (+ vendor/mediabunny.js, h264-mp4-encoder) · video-ui.js · render-bridge.js
Sunucu        api.php, server/*.php (kadro/bülten/tahmin kaynakları), cron.php, render.php, export.php
```

### Üç stüdyonun ortak altyapısı (V108)
- **Sahne:** üçü de `SekmeScene.create(...)` kullanır. Stüdyo bayrakları: `penaltyStudio`,
  `freeKickStudio` → yakın plan forma baskı çözünürlüğü (1536 px), yüz LOD mesafesi, kafa
  oturtma; `brandBoards`/stüdyo → reklam panolarında lig yerine NEXT 90 SIM.
- **Kaleci:** penaltıdaki dalış poz alanları (`penaltyDive`, `dive`, `diveSide`, `diveLift`,
  `saveReach`, `keeperHold`) serbest vuruşta aynen kullanılır.
- **Baraj:** maç motorundaki `wallSet` / `wallJump` poz alanları serbest vuruş stüdyosunda kullanılır.
- **File:** `open-football-adapter.containNet` her üç akışta topu fileye hapseder; file dalgası
  `chance.penaltyContact/penaltyFlight/penaltyNetContact` alanlarıyla tetiklenir.
- **Video:** `SekmeVideo.create(job)` — 1080×1920, 60 FPS, ses olayları (düdük/şut/sonuç).

### Koordinatlar
Metre; saha 105×68. `x` hücum yönü (+52.5 kale çizgisi), `y` yukarı, `z` hücum yönüne bakarken
sağ. Kale ağzı |z|<3.66, y<2.44. Top yarıçapı 0.11 m. Yön (heading): `atan2(dx, dz)`.

## 4. Serbest Vuruş Stüdyosu (V108) — özet
- Motor: `assets/freekick-engine.js` (`Next90FreeKicks.create({seed, mode:'team'|'duel', lineups,
  shooters?, keepers, format:'five'|'complete-five'|'three'|'single', spots:'varied'|'central'|'left'|'right'|'long'})`).
- Her vuruş: ceza sahası dışı nokta (18–32 m), mesafeye göre 3–5 kişilik baraj (9,15 m, yakın direği
  kapatır, vuruşta zıplar), baraj gölgesinde kalecinin konumu, tepki gecikmesi + uzanma elipsi.
- Teknikler: falso (iç ayak), dış ayak (trivela), topspin düşen, knuckleball, sert vuruş, baraj altı.
- Sonuç: istenen sonuç (oyuncu kalitesi ağırlıkları) fiziksel aday vuruşlar arasında aranır;
  bulunamazsa fiziksel sonuç geçerli olur. Testte %99,8 eşleşme.
- Zaman çizelgesi (her vuruş 8,8 sn): hazırlık → düdük 1,25 sn → koşu 1,55 sn → temas 2,6 sn →
  sonuç → tepki → gol/kurtarış/direkte 5,35 sn’den itibaren ağır çekim tekrar (topu izleyen kamera).
- Kameralar: oyuncunun arkasından (varsayılan), omuz üstü, yayın açısı, kale arkası.
- UI: `freekick.html` + `assets/freekick-ui.js`; dışa açık API `window.Next90FreeKickStudio`.

## 4b. V109 eklemeleri
- **Sevinç paketi** `assets/celebration-pack.js`: 100 adlandırılmış gol sevinci (8 varış: diz üstü/göğüs üstü/yan kayış,
  zıplayıp dönme, sıçrama, diz çökme, tek diz; 43 imza hareket) + 14 takım rutini. Normal maçta gollerin ~%85’i paketten
  seçilir (`celebration.js plan()`), penaltı/serbest vuruş tepkileri ve final sevinçleri de paketi kullanır.
  Sahne kancası: `scene.js` → `CelebrationPack.apply` (golcü) ve `CelebrationPack.team` (takım arkadaşları).
- **Serbest vuruş noktaları:** `schedule()` — sol/sağ noktalar birebir ayna çiftleri (bir sol ayaklıyı zorlayan nokta,
  sağ ayaklıyı zorlayan aynasıyla eşleşir), ayrıca merkez ve uzak mesafe; her turda iki taraf aynı noktadan vurur.
- **Millî baraj:** düelloda millî forma seçilince barajı o ülkenin gerçek kadrosu (isim + forma numarası) oluşturur,
  formanın dönemine en yakın yıl seçilir (`assets/national-walls.json`, `tools/build-national-walls.cjs`, 16 ülke).
- **Güvenli alan:** serbest vuruş grafikleri penaltı stüdyosundaki bantla birebir aynı yere taşındı; kamera aksiyonu
  bandın üstünde tutar.
- **Penaltı:** teknik etiketi + hız (ayak içi köşe, doksana, sert, ayak üstü güçlü, ayak dışı, Panenka, ortaya…);
  ayak dışı vuruşta falso ters yöne. Sonuç modeli ve rastgele akış değişmedi (testler aynı sayıları verir).

## 4c. V110 eklemeleri
- **Serbest vuruş sahnesi:** ekranda baraj, kaleci ve vurucu; hakem yalnız kadraja sığıyorsa görünür (V111, `refereeSpot`). Vurucu topu yerleştirir,
  geri çekilir, odaklanır; kaleci önce yakın direkte barajı yönetir (kol işareti), sonra yan adımla açıortay
  konumuna geçer (League-Soccer `goalie_default` uyarlaması). Kısa mesafede bazen barajın arkasına bir oyuncu yatar
  ve alçak şutları fiziksel olarak keser. Taraftar: “eşit” seçilirse stadyum uzun eksen (z=0) boyunca tam ikiye
  bölünür; tek taraf seçilirse tüm tribün o takımın.
- **Sevinç kuralı (stüdyolar):** her penaltı/frikik golünde vurucu topun önünde *küçük* bir sevinç yapar (yerinde, kayışsız);
  kaçırınca bazen GameplayFootball “üzgün” klibi. Seri bitince kazanan köşeye koşar ve *büyük* sevinç (çoğunlukla diz
  üstü kayış, çimde iz bırakarak).
- **Sevinç paketi v110:** 106 sevinç (6’sı GameplayFootball el yapımı `happy_extreme/happy_normal` klipleri), koşu
  sırasında iki kolun da oynadığı 6 kol düzeni, maç gollerinin ~%41’inde kayış (%28 diz üstü), stüdyoda kayış öne
  ilerler ve **çimde kayma izi** bırakır (`useTrails`, geri sarınca sıfırlanır).
- **Fizik:** penaltı uçuşu `ball-aero.js` ile (çözücü hedef/zamanı korur, sonuç değişmez); maç şutlarında hava direnci
  sürükleme krizi eğrisine bağlandı (`football-physics.js`).
- **Maç taktikleri:** top kazanımından sonraki 6,5 sn kontra koşu hatları; pres tetikleyicileri (kenar çizgisi tuzağı,
  geriye dönük top alma) ve rakip kontrasında geri koşu (`collective-play.js`).
- **Görünüm:** forma/şortta prosedürel örgü normal haritası, şort numarası 512 px.
- **Serbest vuruş kalite ayarı:** Yüksek/Dengeli/Hızlı (site geneli `SekmeGraphics` ile ortak).

## 4d. V111 eklemeleri
- **Hava durumu** `assets/weather.js` + `assets/weather-ui.js`: Açık / Yağmurlu / Karlı; maç sayfasında kamera
  seçiminin yanında, penaltıda “3 · Kurallar ve tribün”, frikikte “4 · Kamera ve görünüm” adımında. Tercih
  `localStorage next90.weather.v1` içinde; yeni her sahne (ön izleme ve MP4 dışa aktarma) aynı tercihi okur, açık
  sahneler anında değişir. Yağış GPU’da sunum zamanından hesaplanır (geri sarma/MP4 deterministik). Render tarifine
  (`exportRecipe`) `weather` eklendi.
- **Grafik:** cilalı top (clearcoat), 32 kenarlı cilalı kale çerçevesi, 10 renkli krampon paleti, yağmurda ıslak
  forma/çim. Kaynak araştırması: `docs/ai/research/GRAPHICS-SOURCES.md`.

## 4e. V112 eklemeleri
- **Sinematik görüntü (Yüksek kalite):** `broadcast-remaster.js` → three.js r160 EffectComposer: HDR RenderPass →
  UnrealBloom (ölçülü; yağmurda biraz güçlü) → OutputPass (ACES/sRGB) → SMAA. Paket: `assets/vendor/three-postfx.js`
  (`tools/build-postfx.cjs`). Hata olursa eski tek geçişli efekt yoluna kalıcı düşer. Dengeli/Hızlı kalitede eski yol.
- **Adım tepkisi:** yağmurda/karda kramponun yere değdiği an (`scene.js` adım algılama) yağmurda su sıçraması, karda kar
  bulutu + kalıcı ayak izi (`weather.js stepFx`, geri sarınca temizlenir).
- **Frikik tribünü:** eşit taraftarda iki grup arasında boş koridor, yelekli güvenlik görevlileri, şeffaf ayırıcı panel +
  korkuluk; taraftarlar takım modunda kulübün asıl renklerini giyer; her takıma kale arkasında 2 dalgalanan bayrak
  (kulüp arması / millî bayrak).
- **Oyuncu donanımı:** tam vücut modelde oyuncuya özel krampon rengi (önceden sabit lacivertti), kaleciye özel eldiven rengi.
- **Diziliş:** üçlü stoper (−10,5/0/+10,5 m), kanat beki hücumda önde, savunmada beşli; ikili stoper sol/sağ şeride ayrılır.

## 4f. V113 eklemeleri
- **Görünür top dönüşü:** frikik/penaltıda top havadayken fiziksel spin vektörü (rad/s) kadar döner (`state.ballSpin`,
  `scene.js` quaternion); ilk temasa kadar.
- **Hava fiziği (frikik):** `ball-aero.js SURFACES` — yağmur: düşük sekme, hızlı kayma; kar: düşük sekme, yüksek yuvarlanma
  direnci. Yağmurda ıslak top kalecinin elinden daha sık seker. Frikik senaryosu seçili hava ile kurulur (hava değişince
  yeniden hazırlanır).
- **Yansımalar:** Yüksek kalitede Poly Haven Stadium 01 **2K** HDRI (CC0).
- **Lisans politikası:** ticari mağaza varlıkları (Fab/Unity, ücretli mocap) hesap/satın alma ister ve çoğu motor dışı ya da
  herkese açık dağıtımı yasaklar; ajanlar satın alamaz. Kullanıcı kendi hesabıyla indirip verirse
  `assets/private-licensed/` altında (repo dışı tutulması önerilir) entegre edilir — bkz. DECISIONS D-018.

## 4g. V114 — yön değişikliği ve eklemeler
- **Kullanıcı kararı (2026-11-08):** dış repo/varlık aranmayacak; geliştirme yalnız Claude Code + Codex’in kendi
  kodlamasıyla. Nihai hedef: “profesyonel yayın” görüntüsü (oyuncu, kaleci, top, çim, kale, taraftar, tribün, atmosfer,
  animasyon). Küçük dokunuşlar + büyük kalite adımları.
- **Sinematik zincir:** RenderPass → BokehPass (alan derinliği, yalnız yakın çekim) → UnrealBloom → OutputPass (ACES) →
  yayın renk ayarı (kontrast 1,05, doygunluk 1,07, sıcak parlak / serin gölge) → SMAA.
- **Kamera:** stüdyolarda yakın plan (<13 m) çekimlerde odak = özne mesafesi, hafif zaman-tabanlı el kamerası salınımı
  (`cinematicCamera`), tekrar ve geniş açıda kapalı. `camera.userData.dof` arayüzü ana maç kamerasına da açık.
- **Atmosfer:** 4 projektör kulesinden yumuşak ışık hüzmeleri (yağmurda ×2,1, karda ×1,7); tribünlerde telefon flaşları
  (açık oyunda seyrek, gol/sevinç/finalde yoğun).
- **Araç:** stüdyolarda `snapshot(t,w,h)` → 1080×1920 tam çözünürlük kare.

## 4h. V115
- `fullbody-runtime.js athleticShape()` (yükleme anında, kemik ağırlıklı gövde şekillendirme), fizik tabanlı sheen kumaş,
  belirgin çim şeritleri (`pitch-detail.js applyPBR`). Kullanıcı beklentisi: her sürümde göze çarpan büyük görsel sıçrama.

## 4i. V116
- Yüksek kalitede güçlü ana ışık/gölge kontrastı (`broadcast-remaster.js`), baldır kası + düzleştirilmiş göğüs/karın
  (`athleticShape`), modern krampon (`scene.js` boot), hıza bağlı koşu eğimi, taraftar kıyafet çeşitliliği.
- Hakem ve yan hakemler de tam vücut MPFB modeli (`OFFICIAL_KIT`, `allVisualActors` resmî görevlileri içerir);
  `actor.uniform` resmîlerde null → `actor.official` koruması zorunlu.

## 4j. V117
- Frikikte yatan oyuncu yönü: `freekick-engine.js wallAt` → heading = baraj normali (kaleye bakar); `lieDown` gövdeyi
  ileri eksen etrafında yatırdığı için vücut baraj hattına paralel uzanır, sırtı baraja döner. Test: `tests/freekick.cjs`.
- Kaleci dirsek pedi (`lowerarm_*` kemiğinde dolgulu halka), daha belirgin V-gövde (`athleticShape` x ölçeği),
  çim aşınması (`scene.js` prosedürel kanvas dokulu `pitch-wear` düzlemleri: kale ağzı, penaltı noktası, orta nokta).

## 4k. V118
- Yatan oyuncu tur bazlı: `create()` içinde ayrı tohumlu `lierRounds` (%38, mesafe < 25,5 m şartıyla) →
  `wallFor(ball,rng,nearSign,lierRound)`. Aynı turda iki taraf da aynı baraj düzenini görür (~%23 tur).
  Ana `rng` akışı korunur (`lierRoll` yine çekilir).
- Yağmurda `smother` (tutma) denemelerinin %40'ı `reflex`e döner (ıslak top eldivenden kaçar).

## 4l. V119
- Taraftar ayrımı tüm modlarda (`scene.js buildSegregation`): her sıra için tribün halkası (`ringOf`, 944 koltuk:
  güney yan → köşe → doğu kale arkası → … ) üzerinde takım değişimi aranır, sıralar arası eşleştirilip doğrusal
  uydurulur. Her sınıra: basamaklı cam panel + çelik alt plaka (`strip`, sabit normal; sıfır genişlikli üçgen YOK —
  NaN normal bloom'da siyah dikdörtgen yapıyordu), eğimli üst korkuluk, direkler, örtülü basamaklar (instanced).
  Sınırın iki yanında 2'şer koltuk boş (`f.segHidden` → `crowd-lod.js` lodHidden), her 3 sırada yelekli görevli.
  `crowdInfo.segregation` sınır çizgilerini verir. V112 frikik koridoru ve maçtaki eski deplasman bariyeri kaldırıldı.
- Kaleci hazır duruşu kaleciye göre 3 imza (klasik / alçak-geniş / eller yüksek) + parmak ucu sekme ve ağırlık aktarımı.

## 4m. V120
- Tribün görevlileri turuncu yüksek görünürlük yeleği (0xfb6a1c, gri reflektif şerit), camın İKİ yanında (her 3 sıra).
  Saha kenarı görevlileriyle aynı turuncu. Impostor renkleri applyVenue'da yenilenir (`spriteTeam104=null`).

## 4n. V121
- **Video kalitesi kilidi:** dışa aktarma her cihazda `high` önayarıyla çizilir (maç `app.js prepareExport`
  quality:'high' + gölge açık; penaltı/frikik dünyası quality:'high', `configureRenderer(renderer,T,'high')`).
  Telefonlarda high önayarı 2048 gölge haritası kullanır (`graphics-settings.js get`). Kodlama zaten kare-kare
  (draw(i/60)) → 1080×1920, tam 60 FPS zaman damgası, 18 Mbps (mobil 16). Sezon videosundaki 6 Mbps kaldırıldı.
- Görüntü zinciri: S-eğrisi kontrast + vinyet (GRADE), SMAA sonrası keskinleştirme (SHARPEN).
- Çim: kameraya yakın ince çim teli gürültüsü (`pitch-detail.js` shader, önbellek anahtarı v121).
- Seremoni bezleri ışıklı kumaş (MeshPhysical + sheen, her karede normal), artık parlayan düz disk değil.
- Hakem santrada oyuncuların üstünde durmaz (`match.js matchClearOfficial`, test `kickoff-referee.cjs`).
- Tribün görevlileri hiç tezahürat yapmaz; kollar aşağıda, eller önde (`crowd-lod.js poseBase`).
- Meksika dalgası: 72 sn döngüde 30 sn, dalga dışındakiler oturur (`scene.js mexicanWave`).

## 4o. V122 (serbest vuruş)
- Vurucu seçimi (`freekick-engine.js skill`): editoryal uzman listesi (genişletildi: İrfan Can, Greenwood, Sara,
  Rafa Silva, Orkun, Olise, Palmer, Wirtz…) + rol tabanı (AM/kanat > CM > ST > DM > CB), rating, iri/uzun santrfor
  cezası. Gol ağırlığı (scoringWeight) artık etkisiz.
- Sonuç dağılımı: baraj ~%6 (önce ~%16); kaçanların çoğu üstten/yandan aut. Teknik seçimi uzman/uzaklık/açıya göre.
- Vuruş süresi değişken: `kick.length` (gol 8,8 sn tekrar dahil; kaçan ≈ resolvedAge+1,75). `kick.start` birikimli,
  `sample()` sıralı arama yapar. Tekrar yalnız gollerde.
- Varsayılan kamera ('behind'): penaltı stüdyosu kadrajı — vurucunun sırtı (isim/numara) ortada, baraj+kale arkada,
  grafik bandının üstünde; uçuşta nişan topu izler. 2B top izi (`ballTrail`) canlı + tekrar.
- Kaçan vuruş: vurucunun yerinde orta plan kısa tepki, kaleci yakın planı yok.

## 4p. V123
- Saç: MeshPhysical + tel kabartması (bumpMap = saç haritası) + saç rengine bağlı sheen; mat "kask" görünümü bitti.
  ANİZOTROPİ KULLANMA: MPFB modelinde teğet yok → NaN.
- Cilt: MeshPhysical + sıcak sheen (pürüzlülük .58 korunur).
- Görüntü zinciri: RenderPass'ten hemen sonra SANITIZE (NaN/Inf → 0, HDR ≤ 64). Bloom artık tek hatalı pikseli
  tüm kareye yayamaz; hata bilerek geri getirilerek doğrulandı (siyah kare %0,5–1,6, normal).

## 4q. V124 (millî takım organizasyonları)
- Yeni yarışmalar: `unl` (UEFA Uluslar Ligi / UEFA Nations League, ESPN `uefa.nations`) ve `intl` (Uluslararası
  Hazırlık Maçı / International Friendly, ESPN `fifa.friendly`). Fikstür: `server/live-sources.php` aylık ESPN işleri;
  `pp_national_allowed` yalnız `assets/national-teams.json` ülkelerini kabul eder; hazırlık maçında en az bir taraf
  güç ≥ 72 (büyük ülke). Ayarlar: `unl_enabled`, `intl_enabled` (varsayılan açık).
- Kadro/ilk 11: mevcut ESPN akışı (açıklanan 11 → `provider-lineup`; yoksa son 3 maçtan `estimated-from-recent-start`;
  millî takımlar için kodlar uefa.nations + fifa.friendly + fifa.worldq.uefa). Teknik direktör: ESPN vermiyor →
  FotMob lig sayfası (`pp_public_leagues` unl 9806 / intl 114; FotMob UNL tablosu yalnız A ligini listeler).
- Düzeltmeler (kulüpleri de etkiler): ESPN `CF-L/CF-R` pozisyonları (3-4-2-1'de 10 numara); istemci dizilişinde
  LM↔LWB, RM↔RWB eşleşmesi (3'lü defansta kanat bekler reddediliyordu).
- Katalog: 85 millî takım (54 UEFA + büyük ülkeler), bayraklar flagcdn'den mevcut dalgalı stilde
  (`tools/national-teams.py`), `crest-fallbacks.js` ve `competition-data.js` gömülü kopyaları güncellendi.
- Yayın: `broadcast.js` temaları `unl` (lacivert + camgöbeği, çapraz şerit) ve `intl` (antrasit + altın, küre çizgileri).
  Amblemler proje çizimi (`tools/competition-emblems.py`); resmî UNL logosu gelirse aynı araçla değiştirilir.
- Görsel: seremonide telefon feneri ışık şovu (instanced; Points tabanlı efektler SwiftShader'da görünmüyor),
  kameraya bağlı çim biçme şeritleri.

## 4r. V125
- Millî davet listesi: `assets/national-callups.json` (ESPN takım id → tarih aralığı, oyuncu listesi, TD, kaynak).
  `pp_national_callup_apply` ESPN geniş havuzunda listede olmayanları "uygun değil" yapar; tahmini 11'de bu oyuncu
  aynı mevki grubundan (G/D/M/F) davetli biriyle değiştirilir; yedekler davetlilerle tamamlanır; TD listeden; adlar
  federasyon yazımıyla (Şimşir, Çalhanoğlu). Maç günü sağlayıcının açıkladığı 11 olduğu gibi kullanılır.
  Her millî ara öncesi bu dosya güncellenmeli (şu an: Türkiye, Kasım 2026, 26 kişi).
- Millî takım adları dile göre: katalog `names:{tr,en}` (İtalya/Italy, Türkiye/Turkey, İngiltere/England…);
  `SekmeCatalog.team()` arayüz diline göre ad verir, `localName()`, dil değişince maç takımları güncellenir.
  Kanonik `name` (sağlayıcı eşleşmesi, ör. "Italia") değişmedi. FotMob TD eşleşmesi sağlayıcı takma adlarıyla.

## 4s. V126 (oyuncu görünümü)
- 38 büyük kulüpte (her ligin büyükleri + UCL) 889 oyuncunun saç tipi ve sakalı FotMob portrelerine bakılarak elle
  etiketlendi (`tools/appearance-labels-v126.json`); ten ve saç rengi aynı fotoğraftan ölçülür
  (`tools/appearance-from-photos.py`, foto önbelleği git dışı). Sonuç `club-rosters-v75.json` appearance.profile,
  `appearanceSource: fotmob-headshot-v126-reviewed`. Stiller: short, cropped, long, coils, twists, bald, receding.
- `club-rosters.js withLooks`: maç günü sağlayıcı (ESPN) 11'lerinde de oyuncu görünümü id/ad ile kadro verisinden
  gelir (önce yalnız tüm takım kadro dosyasından geldiğinde kullanılıyordu). Önbellek `?v=126`.

## 4t. V127
- Resmî UEFA Nations League logosu (kullanıcı verdi: `assets/competitions/source/unl-official.png`) → unl.png, thumbs,
  broadcast light (koyu yazılar beyaza çevrildi) / dark, `competition-data.js` gömülü kopyaları. Logo önbelleği ?v=126.
  UNL teması: logodaki renkli üçgen bayrak motifi + skor tabelası altında çok renkli şerit.
- Telefon profili (`SekmeGraphics.mobile`, preset `lite`): telefonda kullanıcının seçtiği ön ayar kullanılır (V121'in
  zorla 'high'ı yalnız masaüstünde), sinematik zincir HDR→ACES→grade (bloom/DOF/SMAA/sharpen/sanitize yok),
  saç/cilt MeshStandard, gölge 1024, seremoni fenerleri yok. iPhone 13 emülasyonu: JS bellek V120 ile aynı
  (318/315 MB), kare süresi ~%35 kısa. GERÇEK CİHAZDA DOĞRULANMADI.

## 4u. V128 (telefon = V107 yükü)
- Kök neden: V116'da `FullBody.attach` içindeki `actor.official` engeli kaldırılınca 50 kenar görevlisi (steward, top
  toplayıcı, basın, teknik ekip) de 53 kemikli tam vücut oldu: 51 → 101 karakter, 2.703 → 5.353 kemik/kare.
  Şimdi yalnız oyuncular + maç hakemleri (`staffRole` referee/assistant/fourth-official); telefonda yalnız orta hakem.
- Krampon çivi/şerit/bağcık nesneleri kaldırıldı (tam vücut modelde zaten gizliydi; oyuncu başına 22 nesne).
- iPhone 13 emülasyonu, penaltı stüdyosu V107'ye karşı: tam vücut 52/51, kemik 2756/2703, nesne 12356/12743,
  malzeme 2797/2748, JS bellek 298/280 MB; telefonda bloom/SMAA yok (V107'de vardı). Gerçek cihazda test edilmedi.
- Şort numarası baskı alanının düz ortasına küçültüldü (`jersey-print.js paintShort`), iki haneli numaralar kesilmiyor.

## 4v. V129
- Kullanıcı isteği: telefonda kalite düşürülmesin. V127'deki telefon "lite" profili kapatıldı: telefon da tam sinematik
  zincir (DOF, bloom, SMAA, keskinleştirme), fiziksel saç/cilt, 4096 gölge, fenerler, tüm maç hakemleri tam vücut;
  her dışa aktarma (telefon dahil) 'high'. Acil durum için yalnız `window.SEKME_LITE_RENDER=true` lite yolu açar.
- Telefon yükü V128'deki asıl düzeltmeyle (kenar görevlileri hafif rigde) V107'ye yakın: iPhone 13 emülasyonu
  tam vücut 55/51, kemik 2915/2703, JS bellek 302/280 MB. Gerçek cihazda doğrulanmadı.

## 4w. V130
- Telefon stüdyoları (penaltı + frikik) maç sayfasıyla aynı modelde: `PHONE_STUDIO` iken önizleme sahnesi
  quality:'balanced', compact (gölge/sinematik zincir yok); dışa aktarmada `sceneTier('export')` önizleme sahnesini
  atıp high + compact:false sahne kurar (DOF/bloom/SMAA/sharpen), video bitince `sceneTier('preview')`. Video kalitesi
  masaüstüyle aynı. Kök neden: V121'den beri stüdyolar telefonda açılışta high sahneyi canlı önizlemede çiziyordu
  (8,6 sn kilit, 57 MB yükleme); şimdi 4,8 sn, 42 MB. API: `sceneTier()`, `sceneTierName`.
- INTRO=0 (penaltı + frikik motorları): video ilk vuruşla başlar (frikik: topu yere koyma). Penaltıda ilk vuruşta
  hakem düdük ara planı yok.
- Frikik gol tekrarı: vurucunun arkasından yüksek yayın açısı; uçuş ve topun ağa girdiği nokta (netContact) aynı kadrajda.

## 4x. V131 (millî maç tahminleri)
- Kök neden: `pp_history_ready` aynı organizasyonda ≥3 tamamlanmış maç istiyordu; UNL/hazırlık için yalnız bu ayın
  (oynanmamış) fikstürü çekiliyordu → tahmin hiç üretilmiyor, bülten "analiz hazırlanıyor"da kalıyordu.
- Çözüm: `pp_live_jobs` UNL ve hazırlık için önceki 2 ayın ESPN beslemesini de çeker (`live-prev1/2`, günlük);
  `pp_history_ready` millî maçlarda her zaman true; `pp_forecast` millî maçlarda katalog gücünden önsel çarpan
  (10 puan ≈ %20 gol beklentisi; az maçlı takımlarda ağırlık artar, `quality.inputs.nationalStrengthPrior`).
  Yayınlanan skor tüm liglerdeki gibi seeded senaryo. Test: `national-competitions.php` (Eyl/Eki/Kas ESPN örnekleri).

## 4y. V132 (millî takım güç modeli)
- `tools/national-ratings.py` → `assets/national-ratings.json`: ESPN'den Mart 2023'ten bugüne 3.349 millî maç
  (Dünya Kupası, tüm kıtaların DK elemeleri, EURO + elemeleri, Copa América, Gold Cup, AFCON, Asya Kupası,
  UEFA/CONCACAF Uluslar Ligi, hazırlık). Elo: K = DK 60, EURO/Copa 50, diğer kıta finalleri 45, elemeler 40,
  Uluslar Ligi 35/30, hazırlık 15; gol farkı çarpanı; ev sahibi +100. Kupa bonusu (DK/EURO/Copa 35, diğer 20; 2 yılda
  yarıya iner), son 10 maç form, kadro kalitesi (ESPN millî kadro × bizim kulüp kadrolarındaki FotMob reytingleri,
  en iyi 16). Önbellek `tools/.national-cache` (git dışı). Her millî aradan önce yeniden çalıştırılmalı.
- `pp_forecast` (unl/intl): Elo farkı + kadro (0,1 reyting ≈ 12 Elo) + form → gol üstünlüğü (Elo×0,0048), toplam gol
  lig ortamından; %70 bu model, %30 modeldeki son millî maçlar (hazırlık maçları yarı ağırlık). Katalogda olmayan
  takım için eski güç önseli. `quality.inputs.nationalModel` ayrıntıları taşır.
- Kadro piyasa değeri kaynağı yok (eklenmedi).

## 4z. V133 (geçişlerde siyahlık / kalite)
- Siyahlık: `broadcast.js` her pozisyon başında/sonunda ve aksiyon anında `state.transition` ile tam ekrana
  rgba(8,22,31,≤.55) perde çiziyordu → kaldırıldı (gol sting'i duruyor). Ölçüm: eski perde anlarında parlaklık
  1 sn sonrasıyla aynı.
- Kodlayıcı: WebCodecs `latencyMode` önce 'quality' (realtime yalnız yedek); kamera kesmelerinde anahtar kare
  (`job.isCut`, maç `prepareExport` + penaltı/frikik draw: kamera >2,5 m sıçrar, yön >~20° döner ya da FOV >6
  değişirse). Yazılım kodlayıcı (telefon yedeği) speed 6→4. Worker önbelleği `?v=133`.

## 4aa. V134 (kendi güncellenen millî reytingler)
- `server/national-ratings.php` (Python aracının PHP karşılığı; çıktı Python ile ≤1 Elo aynı). `pp_update` her
  çalışmada `pp_nr_update`: 16 millî organizasyonun bu ay + önceki ay ESPN beslemesi (bu ay 3 sa, önceki 12 sa
  önbellek; web isteğinde en çok 6, cron'da 32 istek), tohum maçlarla birleşir, Elo/kupa/form yeniden hesaplanır →
  `storage_dir/national-ratings.json`; `pp_forecast` onu okur (yoksa `assets/national-ratings.json` tohumu).
- Geçici tahmin: millî maç tahmini, iki takımdan birinin 10 gün içinde daha önce oynanmamış millî maçı varken
  yayınlanırsa `nationalProvisional`; o maç(lar) oynanınca ve başlama saatinden önce güncel reytinglerle yeniden
  üretilir (`revision`, `revisedAt`, `previousPublishedScore`). 22–23 Ekim kilitli tahminlere dokunulmaz.
- Kadro kalitesi (squad) tohumdan gelir; yeni millî kadrolar için ara sıra `python3 tools/national-ratings.py`.

## 4ab. V135
- Millî reyting hafızası kalıcı ve kesintisiz: `pp_nr_fetch` tohum tarihinden bugüne HER ayı kapsar (bu ay 3 sa,
  önceki ay 12 sa, daha eski aylar bir kez çekilip `finalAt` ile kapanır); uzun sunucu duraklamaları otomatik
  tamamlanır. Tüm sonuçlar `storage_dir/national-ratings.json` `games` listesinde birikir; Elo her seferinde tüm
  geçmişten hesaplanır (kulüp liglerindeki geçmiş sonuç mantığıyla aynı).
- Model ve geçici-tahmin kuralı yalnız unl/intl değil, iki taraf da reytingli millî takım olan HER fikstüre uygulanır
  (ileride bültene eklenecek eleme/turnuva fikstürleri dahil).

## 4ac. V136 (ACİL: canlı veri + bellek sızıntısı)
- `data/private/state.json` (V110'da bir testin yazdığı, 680 maç / 0 tahmin) yanlışlıkla commit edilmişti ve V110+
  güncelleme ZIP'lerine girdi → sunucuya yüklenince canlı tahminleri sildi. Dosyalar git'ten çıkarıldı,
  `.gitignore` `data/private/*` (yalnız .htaccess izli). Testler `NEXT90_STORAGE_DIR` geçici klasörünü kullanır
  (`pp_config`, `run-all.cjs`). ZIP üretiminde `data/` her zaman hariç tutulmalı.
- Millî reyting güncellemesi yayın döngüsünden SONRA çalışır (web isteğinde ≤2 besleme ve yalnız süre kaldıysa);
  web isteğinin 14 sn yayın bütçesini tüketemez. En yeni ay önce çekilir.
- Bellek sızıntısı: sahne `dispose` hava durumunu silmiyordu; `weather.js`'in genel `live` kümesi her silinen sahneyi
  (önizleme/video/analiz) bellekte tutuyordu. Düzeltildi: iPhone emülasyonunda video sahnesi 380→263 MB, geçiş tepesi
  464→338 MB, 3 tekrarlı geçişte sabit (E260/P255). Telefonda 1K HDR + 2048 gölge; dışa aktarma her karede yield.

## 4ad. V137 (canlı millî aday kadrolar)
- `server/national-squads.php`: önümüzdeki 10 gün içinde millî maçı olan takımlar için Wikipedia makalesinin
  "Current squad" bölümü (index.php?action=raw, 12 sa önbellek, 429'da 6 sa bekleme, cron 6 / web 1 sayfa).
  Ayrıştırma: oyuncu adı/mevki/forma no/kulüp, aday kadronun maç tarihleri (geçerlilik penceresi), teknik direktör.
  Çıktı `storage_dir/national-callups-live.json` (ESPN takım id anahtarlı) → `pp_national_callup` önce bunu, yoksa
  editoryal `assets/national-callups.json`'u kullanır. ESPN geniş havuzundaki davetsiz oyuncular tahmini 11'den
  çıkarılır, forma numarası kadrodan gelir. `en.wikipedia.org` izinli host. SofaScore otomatik erişime kapalı (403).
- Sınır: ESPN havuzunda hiç olmayan yeni davetliler tahmini 11'e giremez (ESPN kimliği yok).

## 4ae. V138 (2v2 oyuncu düellosu)
- Penaltı ve serbest vuruş stüdyolarında “Kapışma” listesine üçüncü seçenek: **2v2 oyuncu düellosu** (`<option value="duel" data-duo="1">`).
  Değer yine `duel` olduğu için tek oyunculu düellonun tüm mantığı (forma, misafir yıldızlar, ortak kaleci, düello finali) aynen
  geçerli; ikili tespiti `isDuo()` = seçili seçeneğin `data-duo`'su. Her tarafa “İkinci oyuncu” seçimi (`penaltyPartner0/1`,
  `fkPartner0/1`, `.duo-only`), seçenekler o tarafın vurucu listesinden kopyalanır (kadro + yıldızlar/ikonlar).
- Motorlar (`penalty-engine.js`, `freekick-engine.js`): `options.partners` (iki oyuncu) verilirse taraf içinde sırayla
  A1, B1, A2, B2… vurulur; dönüşte `partners` alanı. Partner yoksa tek oyunculu düello birebir aynı.
- İlk kez 2v2 seçildiğinde (veya `?mode=duo`) vitrin ön ayarı: Barcelona + Messi & Yamal vs Real Madrid + Ronaldo & Mbappé.
- Grafikler: tanıtım/kazanan panelinde iki portre üst üste ve “Soyad & Soyad”; finalde kazanan ikili birlikte sevinir
  (ikinci oyuncu slot 10). Yüzler ve portreler hazırlıkta ısıtılır.
- Telefon: FK paylaşım hatası artık sessiz kalmıyor, indirmeye düşüyor (penaltıdaki gibi). Test: `tests/duo.cjs`.

## 4af. V139 (canlı sunucuda maç yok + telefonda hata)
- Yerel tanı: güncel kod boş veriyle, V107/V110 `state.json` ile ve yalnız ziyaretçi tetiklemesiyle hatasız; 9–14 Kasım millî
  ara (kulüp maçı yok), bu pencerede yalnız Uluslar Ligi/hazırlık maçları var. Kullanıcı sunucusunda neden olmadığı
  görülemiyor → **`durum.php`**: PHP/cURL, veri klasörü ve `state.json` yazılabilirliği, cron son çalışma, kayıtlı maç/tahmin,
  önümüzdeki 6 gün, kaynak başına durum/hata, canlı ESPN testi; “Verileri şimdi topla” (POST `durum.php?action=collect`,
  cron.php gibi 4'er kaynak, aynı site, kilitli) cron olmadan veriyi doldurur.
- Ziyaretçi yenilemesi artık 1 yerine en fazla 3 kaynak çeker (~7 sn bütçe; ilk kaynak hep çekilir).
- Stüdyolar (telefon): ses bağlamı MP4 düğmesine basıldığı anda açılır (iOS uzun sahne kurulumundan sonra sesi başlatmıyor,
  5 sn sonra “zaman aşımı” ile export iptal oluyordu); ses başlamazsa video sessiz hazırlanır. Sahne hazırlığı telefonda
  120 sn'ye kadar bekler; yüz/portre/arma ve kadro zenginleştirme zaman aşımı artık ölümcül değil.

## 4ag. V140 (KÖK NEDEN: korunan tahmin kilidi tüm güncellemeleri durduruyordu)
- `server/forecast-lock.php`: veri klasöründeki `forecast-lock-20261022-23.json` (22–23 Ekim tahminleri) `state.json` ile
  uyuşmayınca `pp_forecast_lock_capture/assert` RuntimeException atıyordu → `pp_update` her istekte iptal (api 503),
  hiçbir lig/Uluslar Ligi yazılamıyordu. V110–V135 paketlerindeki eski `state.json` sunucudakinin üstüne yazılınca bu
  durum oluştu; sonradan V107 datası konsa da kilit dosyası kaldığı için düzelmedi. Artık assert yalnız günlüğe yazar,
  okunamayan kilit yok sayılır, `pp_update` başta `pp_forecast_lock_merge` ile korunan kayıtları geri koyar.
- Yayın döngüsünde tek bir maçın tahmin hatası artık tüm güncellemeyi durdurmaz (try/catch, maç atlanır).
- Test: `tests/forecast-lock.php`. Kullanıcı durumunun kopyası (V110 state + uyuşmayan kilit, cron yok) 12 ziyarette
  bültene 26 UNL + 6 hazırlık maçı getiriyor.

## 4ah. V141 (cron'suz hızlı dolum + aday kadro her kaynakta)
- Canlı site: https://darkgreen-penguin-901774.hostingersite.com (Hostinger, PHP 8.3, cron YOK). `durum.php` ile izlenebilir.
- `pp_due_jobs`: önümüzdeki 6 günde maçı olan ya da hiç çekilmemiş kaynaklar öne (`windowPriority`). Ziyaretçi yenilemesi
  6+ kaynak eksikse 10 kaynağa kadar (~25 sn bütçe) çeker; yayın sınırı ziyaret başına 4. Boş veriden ilk ziyaretten
  ~20 sn sonra Uluslar Ligi bültende.
- `pp_national_callup_filter` (player-lineups.php), `pp_coaches_finalize` başında her dönüş yolunda: resmî kadro
  (provider-lineup) dışındaki tüm tahmini millî XI/yedeklere aday kadro uygulanır; çağrılmayanlar aynı hattan en yüksek
  reytingli davetli ile değişir (kulüp kadrosundan yüz/reyting), kalan davetliler yedeğe eklenir, teknik direktör
  federasyon listesinden. Canlıdaki hata: FotMob “son 11” yolunda İrfan Can/Kerem kalıyordu. Test: `tests/callup-filter.php`.

## 4ai. V142 (iPhone 13: “bu sayfada birçok kez sorun oluştu” — sekme bellek çöküşü)
- Ölçüm (WebGL çağrıları sayılarak, iPhone 13 profili): V130 katmanlı model ön izleme ~230 MB doku + MP4'te ikinci yüksek
  sahne ~340 MB + tam sinematik zincir RT'leri → iOS WebGL belleğini geç bıraktığı için ~600 MB+ tepe. V127'de bulunan
  “tam çözünürlük bloom/DOF/SMAA/sharpen arabellekleri iPhone'u öldürür” notu V129'da yanlışlıkla geri alınmıştı.
- iOS (`IOS_STUDIO`): stüdyolar yüksek sahneyi bir kez kurar, katman değişimi yok (export ek ~70 MB); `broadcast-remaster.js`
  iOS'ta LITE zincir (HDR→ACES→grade). Android katmanlı modelde kalır.
- Çöküş koruması: `sessionStorage['next90-export-<sayfa>']` hazırlık/export sırasında set edilir; sekme ölürse sonraki
  açılışta hafif (balanced, compact) sahne kullanılır.

## 4aj. V143 (seremoni logoları + düelloda takım forması)
- `pregame-ceremony.js`: seremoni bezleri yeniden ışıksız `MeshBasicMaterial` (V107 görünümü), renk 0xd6d6d6 → beyaz bloom
  eşiğinin (0.74) altında, logolar kendi renk/kontrastıyla; logo büyütüldü (690→760 px), halka inceldi. V121'deki ışıklı
  kumaş + sheen, floodlight ve ACES ile logoları yıkıyordu.
- Düello/2v2 forma: penaltı `penaltyGuestKit` ve FK `fkKit0/1`'e `team` seçeneği (“Seçtiğin takımın forması (Kadro)”):
  forma, isim ve arma seçilen kadro takımından; oyuncu kendi numarasıyla (Messi 10, Yamal 10, Ronaldo 7, Mbappé 10).
  2v2 vitrin ön ayarı artık Barcelona / Real Madrid formasıyla açılır.
- Not: kullanıcı V141'i (aday kadro filtresi) yüklememişti; canlı `build.php` 140 gösteriyordu.

## 4ak. V144 (millî 11: TFF aday kadro + BSD beklenen 11 + numaralar)
- BSD (sports.bzzoiro.com, `Authorization: Token`, anahtar sunucuda config/`bsd-credentials.json`): millî maçlar da var
  (UNL league_id 64; Türkiye team 932). `/api/v2/events/{id}/lineups/` → `lineup_status` predicted/confirmed (beta, AI),
  `unavailable_players` (injured/suspended). BSD millî **aday kadroyu bilmez** (squad uç noktası boş; tahmini yedeklerde
  İrfan Can, Kerem, Altay, Şengezer vardı). `bsd_national_lineup()` tarih + takım adıyla (pp_provider_name) eşleştirir.
- `pp_national_callup_filter($snap,$m,$now,$cfg)` yeniden yazıldı: kim oynayabilir = aday kadro; kim başlar = BSD beklenen
  11 (sağlayıcı XI'nın formasyon slotlarına grup bazlı), BSD sakat/cezalı çıkarılır; yedek: BSD yedekleri sonra reyting,
  kaleciler önde, ≤12; numara: federasyon > sağlayıcı millî no > bilinen (Hakan 10, Arda 8, Orkun 6, Kenan 19) > boş no.
  Grup: kaleci federasyon listesinden, saha oyuncusu kulüp kadrosu doğal rolünden; reyting statik kaynaktan → idempotent.
- `assets/national-callups.json` Türkiye: 26 kişi + mevki + Wikipedia numaraları (TFF 6 Kasım listesi, haberlerle teyit).
- `durum.php`: BSD anahtarı tanımlı mı satırı.

## 4al. V145 (Transfermarkt aday kadro + elle düzenleme)
- Kaynak araştırması (9 Kasım 2026, Türkiye): TFF listesi 26 kişi (haberlerle teyitli). **Transfermarkt** millî takım
  `kader` sayfası birebir aynı (Kerem/İrfan Can/Altay/Şengezer yok; Hakan kaptan). FotMob millî kadro listesi ESKİ (Kerem,
  İrfan, Altay var); BSD tahmini 11/yedekleri de aday kadroyu bilmiyor (Kerem 11'de); BSD squad uç noktası boş.
- `server/national-transfermarkt.php`: `pp_tm_parse` (isim, hat, ayrıntılı mevki, no, kaptan, kulüp), `pp_tm_callup`;
  `assets/national-transfermarkt.json` 85 millî takımın TM slug/id'si. `pp_ns_update` önce TM (6 sa önbellek, 403/405/429'da
  2 sa bekleme), olmazsa Wikipedia. TM sık istekte 405 veriyor → nazik kullanım şart.
- `pp_national_callup` önceliği: elle (`national-callups-manual.json`) > canlı (TM/Wikipedia) > editoryal; eksik no/teknik
  direktör editoryal listeden.
- **`kadro.php`**: şifreli (ilk kullanımda belirlenir, hash `kadro-admin.json`) elle aday kadro / ilk 11 / diziliş / TD
  düzenleme; kayıt takımın bu aradaki son maçına kadar geçerli; “Otomatiğe dön”.
- Filtre: diziliş elle > BSD > sağlayıcı; elle XI'da hat sayılarına en yakın şablon; oyuncu-slot ataması doğal role göre
  açgözlü maliyet (`pp_lineup_role_cost`).

## 4am. V146 (iPhone: MP4 bittikten sonra sayfa yenileniyordu)
- iPhone 13'te export tamamlanıyor, ardından sekme çöküyordu: 3D sahne (~400 MB GPU) + bitmiş MP4 blob + 1080×1920
  `<video>` ön izleme aynı anda. iOS'ta (`IOS_STUDIO`) MP4 hazır olunca `releaseScene()` sahneyi ve WebGL bağlamını
  bırakır (`forceContextLoss`), `<video preload=metadata>`; Oynat/ileri sarma/yeni MP4'te `ensureScene()` aynı seriyi
  (aynı contest, yeni senaryo değil) yeniden kurar.

## 4an. V147 (file, düello portreleri, FK gerçekçiliği)
- `scene.js` kale filesi: her yüzde eşit ~24 cm göz (arka/çatı 31 ip, yatay 11 sıra, yan/çatı derinlik 9 ip; çatıya
  çapraz ipler eklendi), renk/opaklık 0xe8eee9/.72. Eski 12 cm göz 1080 px'te hareli yüzey yapıp topu gizliyordu.
  Tüm modlarda (maç, penaltı, FK, konsept) aynı `SekmeScene` filesi. Fizik (düğüm yer değiştirmesi) değişmedi.
- Düello portreleri: kulüp kadrosundan seçilen oyuncunun `portrait.php` adresi stüdyoda çalışmıyordu (yalnız kayıtlı
  maç XI'ları); `portraitFor()` önce yerel `assets/faces/player-portraits.json` fotoğrafını kullanır (ör. Yamal 745.webp).
- FK takım modu: en iyi **5** vurucu sırayla (önce 3); `SPECIALISTS` 36 güncel frikikçiyle genişledi.
- FK gol seçimi: `ok` artık gol için kaleci geçiş mesafesi ≥1.28 (uzanma elipsinin açıkça dışı) ya da parmak ucu teması
  ister → kaleci yanından sızan gol 423'te 2 (yedek seçim).

## 4ao. V148 (marka panoları)
- Sahibin isteği: oyun içinde hiçbir panoda “NEXT 90 SIM” yazısı olmayacak. `stadium-boards.js` `house()` artık yalnız
  sayfanın profil resmi (assets/next90sim.png) + büyük `@next90sim`, yan yana ortalı (stüdyolar ve brandBoards maçları).
  `tests/freekick.cjs` bunu doğrular. Not: `brand-config.js` `name` alanı yalnız sayfa başlıklarında kalır.
- Kullanıcı: iPhone'da FK MP4 %20'yi yeniden başlamadan geçti (V146–V147 düzeltmeleri sahada çalışıyor).

## 4ap. V149 (skor tablosu + zemin, sıralı geliştirme 1. adım)
- Penaltı skor tablosundaki ani ölüm aralık etiketi (“6–8”) kaldırıldı (`label:''`); FK tablosunda zaten yoktu.
- Zemin: biçme şeritleri 14×7.5 m → 20×5.25 m (`STRIPES` scene.js, tufts rengi pitch-detail.js). Renk/parlaklık/ton
  eşleme DEĞİŞMEDİ (kullanıcı: parlaklık/kontrast oynaması istemiyor; V121 seremoni dersi).
- Sıralı geliştirme planı (kullanıcı sırası): zemin ✓ → kale (file V147 ✓; sırada sallanma) → top fiziği → top →
  oyuncular → kaleci → stadyum → taraftar/animasyonlar. Her adımda önce/sonra görüntüsü.

## 4aq. V150 (kaleci gözü kamerası)
- Penaltı: yeni `penaltyCamera` seçimi (Yayın kamerası / Kaleci gözü). FK: `fkCamera`'ya `keeper`.
- Kaleci gözü: kale çizgisinde göz hizası (penaltı x=52.05,y=1.74; FK kalecinin yüzünün 0.38 m önü, barajın açık
  tarafına 0.42 m eğik, y=1.8). Vuruştan önce dar açı (penaltı fov 27, FK 17) vurucuya; temasla genişleyip (≈56–58)
  topu izler. Vurucunun üstünde maçtaki gibi isim etiketi (`nameTag`/`shooterTag`, temas anına kadar). Tekrar ve final
  kameraları değişmedi; MP4 de seçilen kamerayla.

## 4ar. V151 (kaleciler vurucu)
- Penaltı düellosunda vurucu/ikinci oyuncu listesine “Kaleciler · diğer kulüpler” (`keeper:club:id`) ve “Kaleciler ·
  millî takımlar” (`national:id`) grupları (yalnız düelloda açık; partner listesi grupları etiketiyle kopyalar).
  Kendi kadrodaki kaleci zaten seçilebiliyordu. Takım penaltılarında kaleci 11. vurucu (motor `automaticKeeperLast`).
- FK: kadrodaki kaleci de listede (` · GK`); düelloda aynı iki kaleci grubu. Motorlar kaleci vurucuyu zaten destekliyor
  (test: Ederson–Uğurcan penaltı ve FK düellosu).

## 4as. V152 (kaleci gözü düzeltmesi, takımlar ayrı, file cebi)
- Kaleci gözü: temasla kamera kalenin içine (x=53.4, y=1.85) çekilir ve sahaya bakar (aim ≈ x 46.2–46.5, y 1.0);
  önceki sürümde uzanan kaleci kamerayı kaplıyordu, yüksek kamerada üst direk bant gibi görünüyordu.
- Takım penaltıları: bekleyen oyuncular her takım kendi tarafında (z işareti = takım; orta yuvarlak), kaleci gözünde
  bir takım solda, diğeri sağda.
- File (kale adımı): `world-upgrade.js netResponse` + top büyüklüğünde cep (r≈0.34 m, 0.1 sn'de açılır, 0.35–0.8 sn
  arası gevşer, en çok ≈0.3 m × enerji); yayılan dalga aynı.

## 4at. V153 (FC tarzı file, top izi, çatı projektörleri)
- File: `LineSegments` yerine 4 bez panel (arka 48×16, çatı 48×14 hafif sarkma, yanlar 14×16 bölüt) + 64 px
  düğümlü ip dokusu (12 cm göz, mipmap + anizotropi; uzakta yumuşak beyaz tül, hare yok). `goal-net-cloth`;
  aynı düğüm haritası/netResponse (cep + dalga) çalışır. Kullanıcı FC27 görselleri referans.
- Top: hızlı topa (>12 m/s, kare arası) yön boyunca top genişliğinde soluk iz (`ballMotionBlur`, durum zamanıyla
  deterministik; MP4 = ön izleme).
- Stadyum: çatı iç kenarında projektör gantrisi (`roof-floodlight-housings/lenses`, 2 instanced çizim, ~3.4 m aralık).
- Kalan (açık, T-11): oyuncu/kaleci animasyon ve taraftar katmanında görünür yenilik bu sürümde yok.

## 4au. V154 (vuruşta çim sıçraması)
- `scene.js updateSpray`: yerdeki top sert vurulunca (kare arası hız <4 → >14 m/s, top y<0.35) vuruş noktasından
  26 çim + 26 toprak parçası (instanced, 2 çizim) kalkar; konum vuruştan geçen durum zamanının saf fonksiyonu
  (ön izleme = ileri/geri sarma = MP4). Düşük kalitede kapalı. Maç, penaltı, FK, konsept hepsinde otomatik.
- Denenip geri alınan: dünya uzayı gece gökyüzü kubbesi (görünen kadrajlarda fark yaratmadı).
- Kalan katmanlar incelendi: oyuncular (mocap idle/koşu), kaleci (yaylanma, adım, kurtarış türleri), taraftar
  (atkı, flaş, meşale, duman, konfeti, dalga) zaten mevcut; hedefli istek bekleniyor.

## 4av. V155 (kaleci kurtarış sevinci)
- Penaltı/FK: kurtarışta kaleci tepkisizdi. Artık tepki yaşı penaltıda 0.9 sn, FK'de 0.75 sn sonra (kaleci doğrulunca)
  `happy(...,'small')` ile sevinç (kutlama paketinden, vuruş indeksine göre deterministik). Tepki süresi penaltıda
  ≈1.5–2.1 sn, FK'de ≈1.6 sn. Tribün tepkisi (kaleci tarafı konfeti) zaten vardı.

## 4aw. V156 (direk titremesi, sekme tozu, yağmurda su)
- `state.woodworkHit={at,sign}` (penaltı: kickContact+flight; FK: 2.6+woodwork.time) → sahnede kale grubu
  ≈18 Hz, ±1.4 cm, 0.75 sn sönümlü titreşir (ölçüldü).
- Sıçrama sistemi: sert sekme (önceki vy<−3.2 → ≥−0.5, y<0.3) küçük ölçekli toz (scale≤0.75); ikinci malzeme hava
  durumuna göre (açık: toprak, yağmur: yarı saydam su, kar: kar) — `sprayWeather` setWeather ve Next90Weather tercihinden.

## 4ax. V157 (karda nefes buharı)
- `scene.js updateBreath`: yalnız kar havasında, görünür her aktörün başından kendi ritmiyle (1.35–1.63 sn) küçük buhar
  bulutu (smokeTexture, yarı saydam .38, kafa bakış yönünde 0.17–0.55 m, ağız hizası, büyüyüp incelir). 44 instanced,
  1 çizim; durum zamanının saf fonksiyonu. Düşük kalitede kapalı. İlk denemede eklemeli karışım karda görünmüyordu,
  sonra yüzü kapatıyordu; ikisi de düzeltildi (görüntülerle).

## 4ay. V158 (Japon Kale + zamanlı anlatım)
- `japon-kale.html`, `assets/japon-engine.js`, `assets/japon-ui.js`: 2–6 taraf; her tarafta 1 kaleci + 1 saha oyuncusu. Takım/serbest ikili adlandırması, ayrı oyuncu/kaleci kadrosu (kulüpler, yıldızlar/ikonlar, millî kaleciler), bağımsız forma takımı ve iç/deplasman/üçüncü/millî forma.
- Çap 24–32 m dairesel arena; her kalede 4,4×2,1 m ağız. Tohumlu kararlar; şut yolu baskısı + mesafe + rastgelelik, gövde aralığı, fiziksel blok/kurtarış/direk/gol. `ball-aero.js` 120 Hz; kayıt 20 Hz. Oyuncu reytingi simülasyon hız/isabet/kaleci erişimini sınırlı etkiler; doğrulanmış gerçek performans ölçümü değildir.
- Eleme: varsayılan 2 gol yiyen çıkar, kalanların **turda** yediği gol sıfırlanır; toplamlar korunur. Puan: atılan +1, yenilen −1, eleme yok; eşit puanda atılan gol, yine eşitse ortak derece. Altın/gümüş/bronz + 4–6 sonuç satırları.
- Video: başlangıç top düşüşü + tüm goller/elemeler + sonuç. Sürekli oyun kaydından kesitler; `segments`, `toVideoTime`, `fromVideoTime`, `liveEvents` ile eşleşir. Genel/aksiyon kamera, aynı ortak `SekmeScene` oyuncu/yüz/forma/animasyonları ve `SekmeVideo` 1080×1920/60 FPS hattı. `japonSides` sadece yeni modda kullanılır.
- `commentary.js` + `commentary-ui.js`: normal maç (resmî/personal/konsept), penaltı/1v1/2v2, FK ve Japon Kale için TR/EN gerçek olay isimleri ve video zamanları; kopyala, TXT/SRT. Ses üretimi yok, seslendirmeye hazır metindir. Maçtaki `playerName` / global actor kimliği kullanılır; kafa/korner yalnız olay/pozisyon verisinde varsa söylenir.
- Sınırlar: eleme 900 sn oyun güvenlik sınırına gelirse şampiyon uydurulmaz, “tamamlanmadı” gösterilir. Fiziksel telefon testi yapılmadı. Yeni arenanın maç süresinde tam MP4’ü bu ortamda baştan sona kodlanmadı; kısa gerçek H.264 1080×1920/60 FPS örneği ve MP4 düğmesi doğrulandı.

## 4az. V159 (üçlüler, sahalar ve Reels/Shorts yayın kadrajı)
- Takım ve özel üçlü modları kaleci + defans + hücumcu; 6–18 aktör. Önceki ikili mod korunur (4–12 aktör). Kaynak ve forma seçimi bağımsızdır. Hazır örnek: Messi/Piqué/ter Stegen ve Ronaldo/Ramos/Casillas; `japon-legends.json` mevcut konsept arşivinden 29 savunmacı/kaleci, yaklaşık 15 KB; üretici `tools/build-japon-legends.cjs`.
- `japon-layout.js` tek geometri kaynağıdır: 2 kale 28×18 m kısa dikdörtgen (~494 m²); üçgen (~658), dörtgen (~817), beşgen (~1029), altıgen (~1233 m²), köşeleri kesilmiş. 4,4 / 5 / 6 m kale genişliği saha ve kale yüksekliğini birlikte ölçekler. `japon-arena.js` paylaşılan çim dokusu ve fileyle ayrı zemin/bant/kale bölgeleri kurar; eski normal saha çizimleri bu modda gizlenir, diğer modlar etkilenmez.
- Fizik: aynı 120 Hz top adımları; çokgen panolar ile aktif kale ağızları aynı sınırlardır. Kaleci kale önünde kalır, defans perdeleme/geri çekilme/serbest top, hücum baskı/ileri koşu; destek oyuncuları topun üstüne yığılmaz. `owner` artık gerçek slot, `actorIndex` şut kimliğidir. Kayıt 20 Hz, özet/kural/puan sistemi değişmedi.
- `japon-camera.js`: aksiyon yayını, saha kenarı, taktik genel. Top, hücumcu, en yakın üç saha oyuncusu, hedef kaleci, kale direk/net köşelerinin perspektif izdüşümü ortak güvenli aksiyon alanına sığdırılır: 1080×1920 x64–884 / y295–1220. Genel plan ilk 1,15 sn, manuel taktik ve finalde saha bağlamını gösterir. Kamera geçmiş kareye bağlı değildir, geri sarma/MP4 aynı.
- `japon-ui.js`: görünür oyuncunun üstünde gerçek adı/kısa adı ve forma rengi; takım adı yalnız hedef kalede ve skor panelinde. Etiket çakışması için dikey kaydırma/bağlantı çizgisi. Top işaret halkası. Skor güvenli bandı y1296–1518 korunur. Tüm etiket/kamera yolları ön izleme ve MP4’te ortaktır.
- Kontrol kapsamı: yeni kamera testi 2–6 taraf, eleme/puan, 10 üçlü senaryo, 2.103 kamera kadrajı; 60 ek üçlü eleme simülasyonunun tamamı süre aşmadan bitti. Chromium/SwiftShader görüntüleri ve kısa MP4 kanıtı HANDOFF’ta; gerçek cihaz testi hâlâ yapılmadı.

## 4ba. V160 (normal futbol kalesi ve filesi)
- Japon Kale’de büyük kalenin ölçeklenmiş klonu yerine metre cinsinden kendi ölçüsünde kale kurulur; 4,4 / 5 / 6 m seçeneklerinde ağ gözleri sıkışmaz. Ön çerçeve üç yuvarlak beyaz direk, arka zemin çerçevesi U biçimindedir.
- File dört yüzeylidir: yanlar, hafif sarkık üst ve eğimli arka yüz; kale ağzı açıktır. Normal maç/penaltı/FK’nin aynı beyaz düğümlü file dokusu kullanılır (12 cm temel göz aralığı). Her kalenin geometri/material kopyası ayrıdır; ortak doku korunur.
- Yalnız Japon Kale’nin görsel `japon-arena.js` yolu değişti; kamera, saha, roller, fizik/puan ve diğer modların fileleri değişmedi. Ön izleme ve MP4 ortak çizim yolunu kullanır.

## 5. Bilinen sınırlar / sorunlar
- Tarayıcı testleri Chromium + SwiftShader yazılımsal WebGL’dir; gerçek iPhone/Android ve
  gerçek GPU FPS ölçülmedi.
- Serbest vuruşta baraj oyuncuları ve kutudaki oyuncular basit poz kullanır (koşu/zıplama);
  ikili mücadele veya kafa vuruşu ile ikinci top (rebound) oyunu yok.
- Oyuncu modelleri MPFB tabanlı stilize modellerdir; yüzler fotoğraf dokusudur, 3D tarama değildir.
- Sevinçler prosedüreldir (eklem açıları); motion-capture klibi değildir. Mixamo animasyonları **eklenmedi** (lisans: Adobe hesabı ve dağıtım şartları; bkz. DECISIONS D-005).
- Normal maç motoru “chance” (pozisyon) tabanlı zaman çizelgesi üretir; tam 90 dakikalık sürekli
  fizik simülasyonu değildir.
- Penaltı uçuşu V110’dan beri `ball-aero.js` ile (T-201); `football-lab.html` / `face-coverage.html` V110’da
  tarayıcıda doğrulandı (T-210), sonraki sürümlerde yeniden doğrulanmadı.
- **Gerçek cihaz:** iPhone 13 çökme düzeltmeleri (V142 tek sahne + iOS LITE zincir, V146 MP4 sonrası sahne bırakma)
  yalnız Playwright iPhone 13 emülasyonunda doğrulandı. Kullanıcı V146–V147 sonrası FK MP4’ün %20’yi yeniden
  başlamadan geçtiğini bildirdi; MP4’ün sonuna kadar oluşup indirildiği bildirilmedi (T-209).
- **Canlı sunucu (doğrulanmadı):** sunucuda BSD anahtarı tanımlı mı, Transfermarkt sunucu IP’sinden erişilebiliyor mu
  (yerelde sık istekte HTTP 405), `kadro.php` şifresi belirlendi mi — bilinmiyor. `durum.php` BSD satırını gösterir.
- Wikipedia “Current squad” sayfaları bazen eski; millî aday kadroda öncelik: elle (`kadro.php`) > Transfermarkt >
  Wikipedia > `assets/national-callups.json` (editoryal, yalnız Türkiye Kasım 2026 penceresi).
- BSD tahmini 11 (beta) aday kadroyu bilmez; yalnız aday listesiyle süzülerek kullanılır (V144).
- Görsel “çağ atlatma” (T-261) kısmi: oyuncu/kaleci animasyonu ve taraftar katmanında hedefli istek bekleniyor;
  parlaklık/kontrast/ton eşlemeyle oynanmaz (V121 seremoni dersi, V143’te geri alındı).

## 6. Önemli dosyalar (hızlı başvuru)
- Sahne: `assets/scene.js` (≈134 KB) — `Boards.create`, `player()`, `update(state, aspect, mode)`.
- Panolar: `assets/stadium-boards.js` (`paint(..., brandOnly)`), yerleşim `assets/stadium-layout.js`.
- Forma baskısı: `assets/jersey-print.js` (`style()` kontrast seçimi, `paint()`).
- Marka: `assets/brand-config.js`, `assets/next90sim.png`.
- Arşiv: `docs/archive/` (V72–V107 sürüm notları, kaynak araştırmaları, lisans notları).

## 4bb. V161 (Küçük Saha 4v4, Japon Kale ve yakın dinamik yayın)
- İki takım/iki kale artık **Küçük Saha Maçı**, süreli 4v4: bir GK ve üç serbest saha oyuncusu. `?mode=small` doğrudan giriş, ana merkezde ayrı bağlantı. Aynı kısa saha ve V160 fileleri korunur. 3–6 kale Japon Kale olarak kalır, her tarafta GK + iki saha oyuncusu. Eski ikili seçimi yeni kullanıcı isteğiyle kalktı (D-022).
- GK listesi gerçek kalecilerle sınırlı; saha oyuncuları herhangi bir mevkiden, kulüp/millî/efsane/ikon kaynağından ve bağımsız forma seçilebilir. Orta saha başlangıç slotu yalnız iki takımda görünür. Finalde küçük saha gol skoru, beraberlik/ortak sıra doğru gösterilir; TR/EN anlatım türü ayrı.
- Ortaya düşen top için tüm hareketler tamamlandıktan sonra gerçek yakınlık/oyuncu becerisi/tohumlu kontrol yarışı çözülür. İvmeli koşu/yavaşlama, topu sürerken kararlı hedef seçimi, açık pas kanalında öndeki takım arkadaşının hareketine pas (2–6 takım), süpürülmüş savunma/blok ve kaleci teması. Fizik ortak ball-aero; sonuçlar yazılmaz.
- `japon-crowd.js`, normal maçın `scene.createSpectator` ayrıntılı modelini beş gerçek pozda, üç görünüm varyasyonuyla örnekler. Küçük birleşik beş sıralı tribün/kırmızı koltuk/arka korkuluk, sahaya göre çevre; taraftarlar tam eşit, kendi forma renklerinde. Gol/sevinç/yenen gol tepkisi gerçek olay zamanından hesaplanır. Büyük eski stadyum ve saha dışı personel bu modda maskelenir; normal maç/penaltı/FK yolu korunur.
- `japon-camera.js`: otomatik kuş bakışı açılış/final kaldırıldı. Sabit eğik yayın yönüyle top/atağa hareket eden hedef ve öngörülü, yumuşak zoom; zaman tabanlı yol önbelleği, geri sarma/export eşdeğerliği. İlgili oyuncular/top/hedef kale 1080×1920 ortak güvenli alanda kalır. Genel taktik açı isteğe bağlı.
- Orta çizgi iki kalede iki kenara uzanır; çok kalede merkezden köşelere sektör çizgileri. Oyuncu isimleri, kalelerde takım adları korunur. V160 normal file değişmedi.
- Yeni `tests/small-sided.cjs` ve tüm regresyon testleri; gerçek Chromium/SwiftShader 2–6 takım görselleri. Kanıtlar ve kalan cihaz/video sınırları HANDOFF V161.

## 4bc. V162 (süreli seri aksiyon, tribün ve ortak millî takımlar)
- İki takım da dahil 2–6 takım için 30/45/60/75/90 sn süre seçimi. Kesintisiz oyun ve 5 sn sonuç ekranı; geri sayım ortak güvenli skor bandında. 3–6 takım varsayılanı puan/seri aksiyon, kısa 0,7 sn gol molası. Küçük sahada 5,8 sn ortak normal maç sevinci: golcü + yaklaşan takım arkadaşları, aynı 100 sevinç planı/takım rutinleri, kendi taraftar tepkisi. Süreye yetişmeyen eleme eksik olarak gösterilir, şampiyon uydurulmaz.
- Yeni tohumlar fiziksel farklı pozisyon/sonuçlar üretir. Son bölümde gerideki takımın baskısı ve çok kalede öndeki rakibe yönelme stratejisi, açık kanallar ve ortak fizik üzerinden çalışır. Sonucu ayarlayan skor yazımı veya kaleci becerisi baskılama yok. TR/EN metinde gerçek süre/format, son 10 saniyedeki gerçek liderlik, gol/eleme ve küçük saha sonuç skoru. Sonucun yanına gereksiz eş zamanlı rutin top anlatımı birleştirilmez.
- Beş sıralı tribünde her takım eşit; sektör aralarında güvenlik koridoru, kademeli duvar ve normal sahnenin aynı steward yapıcısı. 2/4/6 tarafta 4/8/12 görevli. Beyaz çizgilerin biçme bantlarında kaybolmasına sebep olan polygon offset çakışması, ayrı boya katmanı/sırasıyla düzeltildi.
- Katalogdaki 85 millî takım gerçek ESPN kadro kaydıyla ortak registry'ye eklendi (180 kulüp korunur, toplam 265). 2.224 oyuncu, takıma ait kaynak URL/tarih ve simülasyon XI etiketi. `national-kit-profiles.js`: 85 millî renk/desen profili ve alternatifleri; mevcut dört atlas korunur. Eksik resmî sezon forması varmış gibi sunulmaz, yeni medya indirilmedi. Hırvatistan dama ve Peru çapraz deseni ortak oyuncu çiziminde desteklenir.
- Tüm stüdyolar aynı millî kadroları/forma profilini kullanır. `SekmeClubRosters.complete` normal maç eksiklerini ortak kayıttan tamamlar. Konsept seçiciye 85 güncel millî kadro ayrıca eklenir; eski tarihî dönemler korunur. Yeni oyuncuların millî forma eşlemeleri ortak düello JSON'una eklendi. JSON cache anahtarları V162.
- Boya çizgileri renk başına, tribün yapıları materyal başına örneklenir; aynı normal güvenlik figürü sakin pozda örneklenir. Japon sahnesinde görünmeyen eski parçalar çizilmez ve karma eski aktör grupları görünür örneklere sıkıştırılır; normal mod yolu korunur. Geometri/model kalitesi ve aydınlatma değişmez.
- Yeni `tests/arena-rush.cjs`, `tests/national-coverage.cjs`; süre/çeşitlilik/güvenlik/boya/anlatım ve 85 ülke kapsamı. Gerçek Arjantin–Fransa penaltı/FK/Küçük Saha hazırlığı doğrulandı. Video ve doğrulama ayrıntıları HANDOFF V162.


## 4bd. V163 (arena mücadeleleri, kaleci oyunu ve net skor)
- Güvenli yayın panelinde süre 36 px, iki tarafın gol skoru 55 px; iki takımlıda yalnız takım/oyuncu grubu adları ve skor. Atılan/yenilen alt satırı, madalya ve sıra bu varyantta yok. 3–6 tarafta daha büyük puan/eleme sayacı ve küçük destek satırı; sıralama korunur.
- `japon-duels.js`: Yuka MIT interpose/evade tahmin uyarlaması ve özgün vücut çalımı, bacak aldatması, geri çekme, rulet zarfları. Taşıma yönü/top dokunuşu ve ortak `athlete-motion.js` pozu aynı tohumlu olaydan. Savunmacı topa dönük kayar, kale hattını kapatır; gerçek ayak/body erişimi temiz top kapma veya geç temastan faul üretir. Dört çalım her zaman başarılı değildir.
- Küçük sahada 5,4 m derinlik/4,9 m yarı genişlik ölçekli ceza alanı ve 5 m nokta. `japon-layout.js` aynı kutu sınıflandırmasını yapar. Kutu içindeki gerçek faul penaltı, dışarıdaki serbest vuruş; top ve oyuncular kademeli yerleşir, atış ortak ball-aero ile çözülür. Son penaltı gerekirse seçilen süreyi uzatır; olay/anlatım/+süre sayacı bunu açıklar. Çok takımlıda faulde avantaj/aksiyon devam eder.
- Kaleci süpürülmüş temasta erişilebilir topu tutar, sonra açık arkadaşına elle atar/yerden yuvarlar. Geri paslar ayakla kontrol/dağıtılır; sıradan oyuncu GK'ye de pas verebilir. Ortak tutuş IK, ayak vuruşu ve prosedürel bırakma pozu. Kayıtlı `holding`/`restart` durumları seek ve export'ta aynıdır; GK gerçek sahibi olabilir.
- Sahipli top dahil tüm aktif oyun adımlarında duvar sınırı; kale ağzında fiziksel gol/direk, erişilebilir kaleci teması, yüksek top için arena tavan yansıması. Taç/köşe/aut sıfırlaması yok. Gol/sevinç sonrası merkezden başlama korunur. Top pas ve şutta gerçek fizik kullanır, skor zorlanmaz.
- TR/EN anlatım gerçek çalım/temiz top kapma/penaltı/FK/tutuş/ayak kontrolü/elle veya ayakla dağıtımı destekler. Cümle yoğunluğu süzülür, bütün rutin olayların okunması zorlanmaz. TTS eklenmedi.
- `tests/arena-duels.cjs`: 45 tohumlu 2/4/6 takım senaryosu, dört hareket, gerçek temas/kutu sınıflandırması/atış, GK/geri pas, sınır ve anlatım; mevcut kamera/rol/süre testleri yeni meşru GK sahipliği ve son penaltı ek süresine uyarlandı. Kanıt/test kapsamı HANDOFF V163.


## 4be. V164 (net yayın, düzenli arena ve taraftar finali)
- `japon-broadcast.js`: ilk1,6sn tüm isimler, sonra tek top sahibi; gerçek kurtarış/tutuş/ayak kontrolünde0,85sn kaleci etiketi, finalde isim yok. Takım adları kalede/panelde korunur. 1080×1920 2D katman ön izlemede de doğrudan çizilir; 3D ön izleme540p performansını korur. Harfler maxWidth ile sıkıştırılmaz, uzun metne üç nokta; çok takım destek satırı20px, isim25px, süre36px/puan36px, iki takım gol skoru55px. Yerel yüksek çözünürlük logoları korunur.
- Kamera `side-full`: bütün saha/kaleleri yandan, düşük eğik eksenle (0,.5,1) ortak Reels/Shorts güvenli alana sığdırır; yeni varsayılan. Önceki yakın aksiyon/saha kenarı/taktik seçenekleri durur. Açılışta bütün isimler için tam kadraj noktaları, aksiyon kamerasında aynı yumuşak yol/zoom; oyun içi sıçrama yok. Finalde galip grup/taraftara yakın bilinçli kesme.
- Sahipli oyunda takım başına bir baskıcı; çok tarafta en yakın iki rakip baskıya çıkar. Diğer saha oyuncuları farklı genişlik/derinlikte destek/alan kapama yapar. Hız/karar aralığı ve birebir mesafeleri dengelendi; pas alıcısı uçuşta hedefte karşılar. Şut menzili/kanal ve rol pas kararını etkiler. Çalım fırsatla denenir, tamamlanmadan sıradan pasla kesilmez; `skill_result` gerçek başarı/başarısızlığı kaydeder. Dört çalım ve temiz top kapma/faul hâlâ tohumlu/gerçek temaslıdır.
- `japon-net.js`: ortak OpenFootball.containNet elastik paneli, ölçülü/eğimli fileye yerel dönüşüm; ortak world-upgrade.netResponse cep/dalga. Gol sonrası eski pause dalı fiziği donduruyordu; şimdi gerçek ball-aero/yerçekimi/zemin sekmesi/file esnekliği devam eder. İlk fiziksel `net_contact` konumu/zamanı/hızı görünür fileyi tetikler. Direkte yerel çerçeve titrer. Elenen kalenin filesi son gol tepkisi bitmeden kaybolmaz. Maçın son golü ve final topu da önceden örneklenir, 20Hz kayıt arası yumuşak enterpolasyon; geri sarma/export aynıdır.
- Sonuç süresi `resultDuration=12`: galip oyuncular/GK kendi taraftar sektörünün yakınındaki ayrı hedeflere4,5m/sn ile koşar; ortak `pack:wave`/`waveCrowd` kutlaması, aynı kendi taraftar tepkisi ve yakın kamera. Tüm galiplerin varışı için süre ayrılır. Beraberlik/eksik elemede uydurma galip yok, ortak derece korunur. Seçilen oyun süresi aynıdır; örn.30sn oyun →42sn video (geç penaltı ek süresi hariç). TR/EN sonuç/taraftar cümleleri gerçek olay/zamanla, rutin çalım sonucu metinleri ekli.
- Menüde Forvet / Orta saha / Defans / Kaleci ve oyuncu havuzları açık yazılır. Roller başlangıç davranışıdır; sahada istenen mevki oyuncusu hâlâ seçilir. Yalnız GK filtresi korunur.
- Yeni `tests/arena-broadcast-flow.cjs`, seçici etiket/tek baskıcı/başarılı-başarısız çalım/hareket eden gol topu/ortak gerçek file deformasyonu ve geri sarma/güvenli tam yan kamera/gerçek taraftar finali kontrolleri. Eski testler 12sn final, dört kamera ve ek top hız/spin metaverisine uyarlandı; geç penaltı fixture'ı yeni fiziksel maçta seed187. Tam test/video/tarayıcı kapsamı HANDOFF V164.


## 4bf. V165 (dar alan futbol kararları, yakın aksiyon ve kısa sonuç)
- `japon-tactics.js`: özgün ölçülü hareket, kararlı niyet/baskı, atış kanalı, destek/alan savunması, pas/şut değerlendirmesi ve duvar yansıması hesabı. Hücumcu kale ağzı merkezine koşmaz; yaklaşık 4–6 m derinlikte bitiriş kanalı arar, açık açıdan ve ayağı topa yakınken şut çeker. Kalecinin gerçek konumuna göre boş köşeye nişan, oyuncu kalitesi/hata payı ve ortak fizik; kaleci becerisi veya skor zorlanmaz.
- Hareket hedefi filtreli, ivme 5,5 / fren 8 m/s², dönüş genelde 3,8 rad/sn ile sınırlı; pas/şut öncesi kısa ayak hazırlığı ve 5 rad/sn hazırlık yönü. Topu alma/yerleştirme ve gerçek temas anına eşlenen ortak vuruş/karşılama. Sahip kaybında eski wind-up temizlenir. Arena müdahaleleri ayakta ayak uzatma; her müdahale normal ortak kayan tackle pozunu tetiklemez. Diğer modlar bu özel bayrakları almaz.
- Top sürme kilitli takip yerine kısa kontrol darbeleri + ortak serbest fizik. Yer pasları gerçek hız/yuvarlanma, alıcıya öngörülü hedef ve makul erişim; kapalı doğrudan kanalda geometrik bank pası. `continuousGround` yalnız arena ball state'inde opt-in; tam R yüksekliğinde kayan topun her adımda yuvarlanma direnci almasını sağlar. `football-animation.receiveWeight` açık gerçek `receiveContact` zamanını destekler, eski varsayılan aynıdır.
- GK: 0,16 sn gecikmeli top gözlemi, aynı aerodinamik/zemin/duvarlar üzerinden 1,2 sn kısa tehdit yörüngesi. Açı/mesafeye göre koruma, yaklaşan sekmede çizgi kesişimini kapama, uzaklaşan/tehlikesiz topta yerini koruma. Tutuşta hareket durur ve oyun kurmak için içeri döner. Ayak/eller yükseklikle ayrılır; gerçek süpürülmüş temasla kurtarış ve kısa toparlanma. Dalış zarfı 0,65 sn sonunda tam sıfırdır; küçük kayan nokta kalıntısı hazır duruşunu kapatmaz. Gelecekteki sonuç okunmaz.
- İki takımda aynı ölçekte gerçek dikdörtgen: dört köşe, dört duvar, 28×18 m standart. Çok kaleli çokgenler/ölçekler aynı. File darbesi dalgasına artık sönümlenmeden önceki gerçek hız verilir; küçük esneme yerine gelen şutun enerjisi görünür olur. Ortak file/zemin/aerodinamik sistemi korunur.
- Varsayılan yakın aksiyon, ilk kareden yakın; ilk 1,6 sn görünür baş etiketleri + skor bandında bütün kadro. Tam yan/taktik alternatifleri korunur. Kritik yakın oyuncu/top ve yakınlaşınca hedef kale; alan dışı boşluk için gereksiz genel kadraj yok. Zoom/aim yalnız aynı top bırakma kesiti içinde yumuşatılır, gol sonrası santrada bilinçli kesme. Aynı kesit içinde kamera sıçrama testi ve safe projection devam eder; reset topu sahanın içinden uçarak enterpole edilmez.
- `resultDuration=4.5`: uzun taraftar koşusu yerine kısa yakın kazanan kutlaması. İki taraf: MAÇ SONU, kazanan/beraberlik, iki skor ve gerçek golcüler (KK dahil). Japon Kale: kazanan takım/oyuncu grubu ve puan; ortak birincilik/eksik turnuva dürüstlüğü. Bütün sıralama verisi API'de kalır. Küçük sahada gol molası 3,2 sn; çokta 0,7 sn, seçilen süreler aynı. 30 sn →34,5 sn video (geç penaltı istisnası hariç).
- TR/EN duvar pası anlatımı gerçek `pattern:wall` olayından; yeni sonuç/kadro metinleri iki dilli. Yeni `tests/arena-football.cjs`, güçlü hareket/oyun/keeper/zemin/kamera/sonuç kontrolleri ve diğer regresyonların son kapsamı HANDOFF V165'te.


## 4bg. V166 (dengeli yayın, anlaşılır kadro ve ilişkili arena hareketi)
- D-027: `broadcast` artık orta mesafe; yaklaşık10×7m saha bağlamı + topun7m yakınındaki5 ilgili saha oyuncusu + yaklaşan kale. Amaç sahayı/pas seçeneklerini okumak, tek oyuncu yakın planı değil. Hedef sahanın içine sınırlandırılır, drop bölümlü yumuşak takip sürer. `side-full` orta çizgide sabit basın tribünü: oyuncu/topa göre konum/zoom değişmez; kısa final yakın kesmesi sürer.
- Kadro arayüzü: 1 Takım kimliği/başlangıç kadrosu, 2 her role özel kartta kaynak kadro + oynayacak kişi, 3 bağımsız forma. TR/EN ve erişilebilir rol isimleri; eski ikon/millî/serbest seçim kaynakları ve GK filtresi aynı.
- `japon-tactics`: ayrı derinlik/genişlik destek hatları, pas sonrası devam, markajdan küçük boşluk arama, ileri açık alıcı/şut kanalı kararları, göreli hızdan önleyici kaçınma. Savunma, pas uçuşunda da şekil/koşucu örtüsünü korur; çok takım serbest topunda en yakın üç baskıcı. Küçük fiziksel çakışma ve kapanma hızı giderilir; ilk dokunuş topu gerçek hızla yumuşatır. Duvar pası sonsuz düzlem yerine gerçek panel sınırına uyar.
- GK: hareket ve bakış için tek heading güncellemesi, gecikmiş gözlem/ölü bölge/yan adım ve dalış boyunca plant. Ortak Motion yeni `keeperSaveAt` / `keeperContactPoint` opt-in alanlarını tanır; parry sonrası uzaklaşan topa el/gövde takibi kesilir. `arenaKeeper` ortak koşu/ready-stance'i kullanır; normal mod varsayılanları aynı. Normal maç template'inden askPass/organize/ceremony vb. pozlar arena'ya taşınmaz. Drop snapshot sonrası aynı adımın ikinci kez entegrasyonu giderilir.
- File: paylaşılan `OpenFootball.containNet` panelinde `netElastic` bayrağı yay/sönüm uygular; top ağı gerip geri bırakır. Arena aynı koordinat adaptörünü kullanır. Render ortak World.netResponse dalgasını korur, o anda topun nete yüklediği gerçek basıncı cep olarak ekler. Ağız/zemin bağları sabit; geri sarma saf frame örneklemesi.
- Yeni `tests/arena-balance.cjs`: orta mesafeli güvenli ve sürekli kadraj, sabit kamera matrisleri, GK tek dönüş/gerçek temas zamanı, sıçramasız oyuncular, ileri seçenek/kaçınma, elastik bırakma ve gerçek yüklü file. Son test ve tarayıcı kanıtları HANDOFF V166'da; normal maç/penaltı/FK ve millî kadrolar korunur.


## V167 güncel arena ve stüdyo sözleşmesi
- Küçük saha 28×18m sabit, 5v5: GK + sol/sağ defans + orta saha + forvet. Saha oyuncusu seçimi serbest; Japon Kale 3–6 taraf × 3 oyuncu. Başlangıçta ortak top yarışı, küçük saha gollerinden sonra yiyenin forvetinin arkadaşına fiziksel paslı santrası.
- Hücum genişliği, geri/duvar pası, örtüşen destek, gerçek ilk vuruş/kafa/orta, plase/sert/yükselen/aşırma çeşitliliği. Tek baskıcı ve bağlı alan/adam örtüsü, top kaybında geri dönüş. Kaleci açı kapatır, gerçek temasla tutar/sektirir; alan dışı ve geri pasta el kullanmaz. Olay/sonuç zorlama yok.
- Galip kendi taraftarına fiziksel koşup kısa kutlar; süre yol uzunluğuna göre4,5–9sn. Çok taraflıda ardından1,8sn altın/gümüş/bronz ve4–6 sıralaması; takım veya gerçek oyuncu grubu isimleri. Ortak dereceler korunur, eksik elemede şampiyon uydurulmaz. TR/EN anlatım gerçek olay/sonuç/video zamanını izler.
- Basın tribünü alçak, ortadan sabit seyirci açısı. Menüye1920×1080 yatay eklendi; basın seçilince biçim elle seçilmemişse yatay olur. Dikey1080×1920 Reels ve aksiyon seçenekleri korunur. Export aynı oran/kamera/HUD yolunda. Kamera yakın/uzak düzlemleri1,5/300, büyük çevre zemin ve boya/şerit sırası siyah tarama/boş arka plan sorununu giderir.
- FK kalecisi aynı ivme/hız sınırlı fiziksel erişim ve görsel dalış kullanır;9,81 yerçekimi, en çok0,38m ek yükseliş, gerçek temas noktası ve opt-in zemin koruması. İç/dış/üst ayak ve alçak falso spin/nişan/vuruş pozuyla ayrılır. Penaltı/FK isim/arma/skor katmanı gerçek1080p; metin yatay sıkıştırılmaz, WebGL önizleme adaptiftir.
- Doğrulama: ilk32/32 tam test; son eklerden sonra31/31 quick + değişmeyen normal motorun önceki18maç/500penaltı testi. Gerçek Chromium/SwiftShader2/4/6 arena, FK/penaltı, seçici isim/kadro/medalya/tribün ve sonlu pozlar. Kısa ürün MP4: dikey1080×1920/60FPS21kare ve yatay1920×1080/60FPS12kare. Bu sürümde tam maç1080p eksportu ve fiziksel telefon/GPU performansı test edilmedi. Kanıtlar `/workspace/artifacts/v167/` (git dışı); devirde ayrıntı var.

## V168 eklemeleri (arena mekânı, akıcı oyun, stüdyo çeşitliliği)
- `assets/japon-venue.js` (yeni, okunabilir UMD): `create(root,layout,sides,{turfMap,brand})` → `{update(time),cull(camera),dispose}`. `japon-arena.js` kurar; `japon-ui.js` kamerayı uyguladıktan sonra `arena.cull(camera)` çağırır. Node'da canvas yoksa dokusuz çalışır. `japon-kale.html` içinde `japon-arena.js`'ten önce yüklenir.
- `japon-engine.js`: `p.carryX/carryZ` (dokunuş yönü = yönelinen yön), ağır dokunuşu kovalama, `loose_ball` eşiği 2,1 m, `beatenUntil/readUntil/burstUntil` düello alanları, `through` pas deseni, mesafeye bağlı pas hızı. `japon-duels.js`: `MOVES` 7 hareket + `verdict()`. `japon-tactics.js`: ara pası adayı (`context.layout` gerekir), boş köşe nişanı, aşırtma kararı, yavaş şutta daha geniş tutuş.
- `penalty-engine.js`: `STYLE_WEIGHTS`/`pickStyle`, yeni `side-netting|roof|roll` stilleri, vuruş kaydında `keeperTiming`, `diveDelay`, `keeperPrep`, `prepPhase`, `prepSide`; koşu stilleri `hop`, `walk`.
- `freekick-engine.js`: `TECH.chip`, `TECH.around` (`nearCurl`: falso yönü yakın direğe göre).
- Ölçüm betikleri repoda değil; aynı ölçüm `E.create({sides,seed,seconds:60,mode:'points'}).liveEvents` sayılarak tekrarlanabilir.

## V169 eklemeleri
- `japon-camera.js`: `fit(...,margin)`; `side-full` planı `margin:.985`; yeni mod `press-follow` (eksen (0,.5,1), FOV 42, izleme yolu/segment mantığı `broadcast` ile ortak). `japon-kale.html` kamera listesinde yeni seçenek; `japon-ui.js` iki basın modunda varsayılan yatay.
- `japon-tactics.js` `carryTarget(p,g,skill,players)`: öndeki savunmacının açık omzuna yönelir (`p.dodgeSide/dodgeUntil`, `p.clock` motor tarafından verilir). `choose`: dolaşım pası kuralı.
- `broadcast-remaster.js` bloom 0,10/0,4/0,92. `scene.js` meşale/duman/konfeti/aşınma tonları. `match.js`: fikstürlü maçlarda `rngOf(seed^0x5e7a11)` ile frikik/korner çeşitlemesi (fikstürsüz test yolunu etkilemez).

## Codex çalışma dalı — T-382 (2026-11-22, V233 tabanı)
- Ortak football-clips geri koşu yönü: Match.sample hızları zaten sahne koordinatında; dir/flank ikinci kez uygulanmaz. Athlete sıfır vx/vz bileşenlerini korur.
- Arena passAim kuru zemin için ortak BallAero ile yavaşlayan topun varışından alıcı payı hesaplar; 5 cm çözünürlüklü en çok 801 kayıtlık saf önbellek. Şut/gol kotası yok.
- Genel grafik, boy/rig, kaleci, savunma ve aksiyon talebinin bütünü tamamlanmış değildir. Bu dal dar ilk düzeltme paketidir; VERSION artırılmadı, yayın yapılmadı.

## V234 — T-382 kalan futbol geliştirmesi tamamlandı
- Ortak hareket: history-free1.42m/stature adım evresi; prosedürel/mocap aynı evre, gerçek dribbling ayağı ve erişim sınırlı temas IK. Normal11v11 markajı ve arena örtüsü koşucu hızını öngörür.
- Arena: kaleci açıortayı/yan top merkezlenmesi, fiziksel curl/knuckle ve uygun teknik pozları, açık koridor/tek vuruş niyeti. Pas payı/kaleci yetişmesi/niyet süresi aynı clear/rain/snow+skid BallAero varışını kullanır.
- Mevcut PBR haritaları arenaya paylaşıldı; çokgen sınırları içinde zamandan hesaplanan rüzgâr/8oyunculu eğilme. High38k/balanced18k, low/mobileExport0 ek yaprak.
-63/63 kontrol,500penaltı+18normalmaç motor testi dahil; düzeltilen6kontrol wrapperPHP ile tekrar geçti. Final hedefli futsal18maç/9örüntü/kale tarafı örtü.987;24gerçek5v5son kontrolde7.5şut/2.04gol,2golsüz. Tüm örneklerde gol artışı yok; ham A/B raporda.
- Chromium/SwiftShader:5v5ve12oyunculuJapon PBR/38k/geri sarma eşit, JS/GL hata0;22oyunculu11v11gerçek çizim. FizikselGPU/iPhone/tamuzunMP4/Hostinger yok. main (PR#1), rapor research/football-upgrade-v234.
