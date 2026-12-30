<?php
// Fotos e produtos cadastrados no painel, lidos pelo site.
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
try {
    $d = ler_json('site.json', VAZIO);
    // Para o site, oculto e excluído são a mesma coisa: não aparecem.
    $d['excluidos'] = array_values(array_unique([...$d['excluidos'], ...$d['ocultos']]));
    unset($d['ocultos']);
    $d['novos'] = array_values(array_filter($d['novos'], fn($p) => !in_array($p['id'], $d['excluidos'], true)));
    echo json_encode(para_saida($d), JSON_UNESCAPED_UNICODE);
} catch (Erro $e) {
    http_response_code(500);
    echo '{}';
}
