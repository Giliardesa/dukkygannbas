<?php
// Fotos e produtos cadastrados no painel, lidos pelo site.
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
try {
    echo json_encode(para_saida(ler_json('site.json', VAZIO)), JSON_UNESCAPED_UNICODE);
} catch (Erro $e) {
    http_response_code(500);
    echo '{}';
}
