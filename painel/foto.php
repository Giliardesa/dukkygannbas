<?php
// Entrega uma foto guardada fora da pasta pública.
require __DIR__ . '/lib.php';
$f = $_GET['f'] ?? '';
if (!is_string($f) || !preg_match(NOME_FOTO, $f) || !is_file(FOTOS . '/' . $f)) {
    http_response_code(404);
    exit;
}
header('Content-Type: ' . array_search(pathinfo($f, PATHINFO_EXTENSION), TIPOS, true));
header('Content-Length: ' . filesize(FOTOS . '/' . $f));
header('X-Content-Type-Options: nosniff');
// Cada envio ganha um nome novo, então a foto pode ficar guardada no navegador.
header('Cache-Control: public, max-age=31536000, immutable');
readfile(FOTOS . '/' . $f);
