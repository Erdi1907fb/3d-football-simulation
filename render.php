<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET' && ($_GET['action'] ?? 'health') === 'health') {
    echo '{"enabled":false,"online":false,"lastSeen":null}';
    exit;
}
http_response_code(410);
echo '{"error":"local_download_only"}';
