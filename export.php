<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET' && ($_GET['action'] ?? 'capabilities') === 'capabilities') {
    echo '{"supported":false}';
    exit;
}
http_response_code(410);
if ($method !== 'HEAD') echo '{"error":"local_download_only"}';
