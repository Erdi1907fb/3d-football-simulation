<?php
declare(strict_types=1);

/* V439: the 11v11 summary of played matches. It is the match studio of index.html (same scene, sound and video export)
   with its own match list; the forecast, season and concept tools stay out. */
header('Content-Type: text/html; charset=utf-8');
$page = file_get_contents(__DIR__.'/index.html');
$out = 'bulletin|archive-select-search|scenario|concept-ui|uefa-bracket|seasons/2026-27|seasons/pt\.1|season-engine|week-engine|season-broadcast|season-ui|lineup-evidence|lineup-warm|penalty-link|commentary|commentary-ui|bulletin-data';
$page = preg_replace('~<script[^>]*src="assets/(?:'.$out.')\.js[^"]*"[^>]*></script>~', '', $page);
$page = preg_replace('~<title>.*?</title>~s', '<title>next90sim · Maç Özeti (11v11)</title>', $page, 1);
$page = str_replace('</head>', '<link rel="stylesheet" href="assets/match-summary.css?v=439">'
    .'<script defer src="assets/real-match.js?v=459"></script><script defer src="assets/match-summary.js?v=456"></script>'
    .'<script defer src="assets/club-name-match.js?v=448"></script>'
    .'<script defer src="assets/match-summary-ui.js?v=442"></script></head>', $page);
echo str_replace(['<body>', '<header><a href="#"'], ['<body data-studio="summary">', '<header><a href="index.html"'], $page);
