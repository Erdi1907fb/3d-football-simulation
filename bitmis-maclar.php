<?php
declare(strict_types=1);

header('Content-Type: text/html; charset=utf-8');
$page = file_get_contents(__DIR__.'/tahmin.html');
echo str_replace(
    ['<body>', 'data-nav="predictions" aria-current="page"', 'data-nav="finished"'],
    ['<body data-studio="finished">', 'data-nav="predictions"', 'data-nav="finished" aria-current="page"'],
    $page
);
