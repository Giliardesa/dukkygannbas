<?php
// Registra o pedido quando o cliente toca em "Enviar pedido pelo WhatsApp". Aberto ao público:
// nomes e preços vêm do catálogo do site, nunca do que o navegador mandou.
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function sair(int $status, bool $ok = false): never {
    http_response_code($status);
    echo json_encode(['ok' => $ok]);
    exit;
}

try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') sair(405);
    $origem = $_SERVER['HTTP_ORIGIN'] ?? '';
    if (preg_replace('#^https?://#', '', $origem) !== ($_SERVER['HTTP_HOST'] ?? '')) sair(403);
    $txt = (string) file_get_contents('php://input', false, null, 0, 20001);
    $e = strlen($txt) <= 20000 ? json_decode($txt, true) : null;
    if (!is_array($e) || !is_string($e['c'] ?? null) || !preg_match(CODIGO_PEDIDO, $e['c'])) sair(400);
    if (!is_array($e['itens'] ?? null) || count($e['itens']) > 100) sair(400);

    preparar_pasta();
    [$produtos, $regras] = catalogo();
    $itens = [];
    $total = 0;
    foreach ($e['itens'] as $x) {
        if (!is_array($x)) sair(400);
        [$id, $tipo, $q] = [$x['id'] ?? null, $x['t'] ?? null, $x['q'] ?? null];
        $p = is_string($id) ? ($produtos[$id] ?? null) : null;
        if (!$p || !$p['un'] || !is_int($q) || $q < 1 || $q > 999) sair(400);
        if ($tipo !== 'un' && ($tipo !== 'cx' || !$p['cx'])) sair(400);
        $valor = $q * ($tipo === 'cx' ? (int) round($p['un'] * $p['cx'] * (100 - $regras['desconto']) / 100) : $p['un']);
        $total += $valor;
        $itens[] = ['n' => $p['n'], 'v' => $p['v'], 'cx' => $tipo === 'cx' ? $p['cx'] : 0, 'q' => $q, 'valor' => $valor] + (isset($p['kit']) ? ['kit' => $p['kit']] : []);
    }
    if (!$itens) sair(400);
    $como = $e['recebe'] ?? '';
    if ($total < $regras['minimo'] || !in_array($como, ['entrega', 'fora'], true)) $como = 'retirada';
    $nome = is_string($e['nome'] ?? null) ? $e['nome'] : '';
    $nome = mb_substr(trim((string) preg_replace('/[\s\p{C}]+/u', ' ', $nome)), 0, 80);

    // Freio contra abuso: 20 envios por hora de cada endereço.
    $ip = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '');
    alterar('envios.json', [], function (array $t) use ($ip) {
        $t = array_filter(array_map(fn($l) => array_values(array_filter($l, fn($q) => $q > time() - 3600)), $t));
        if (count($t[$ip] ?? []) >= 20) sair(429);
        $t[$ip][] = time();
        return $t;
    });
    // Mesmo código = o cliente tocou de novo ou ajustou o carrinho: fica só o último envio.
    alterar(arquivo_pedidos(agora()), [], function (array $l) use ($e, $nome, $como, $itens, $total) {
        if (count($l) >= 3000 && !isset($l[$e['c']])) throw new Erro('limite de pedidos do mês');
        $l[$e['c']] = ['t' => time(), 'nome' => $nome, 'como' => $como, 'itens' => $itens, 'total' => $total];
        return $l;
    });
    sair(200, true);
} catch (Throwable $x) {
    error_log('pedido: ' . $x->getMessage());
    sair(500);
}
