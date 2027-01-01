<?php
declare(strict_types=1);

// As fotos e a senha ficam fora da pasta publicada pelo Git (ao lado do public_html),
// para que uma nova versão do site nunca apague nem exponha esses arquivos.
define('PASTA', dirname(__DIR__, 2) . '/dukky-painel-dados');
define('FOTOS', PASTA . '/fotos');
const LOCAIS_FIXOS = ['inicio', 'inicio-celular', 'qualidade'];
const TIPOS = ['image/webp' => 'webp', 'image/jpeg' => 'jpg', 'image/png' => 'png'];
const NOME_FOTO = '/^[a-f0-9]{24}\.(webp|jpg|png)$/D';
const CODIGO_PEDIDO = '/^[A-HJ-NP-Z2-9]{6}$/D';
const VAZIO = ['fotos' => [], 'extras' => [], 'novos' => [], 'categorias' => [], 'gramaturas' => [], 'destaques' => [], 'excluidos' => [], 'precos' => [], 'ocultos' => []];

class Erro extends RuntimeException {}

function agora(): DateTimeImmutable { return new DateTimeImmutable('now', new DateTimeZone('America/Sao_Paulo')); }

/** Pedidos enviados pelo carrinho: um arquivo por mês, com o código do pedido como chave. */
function arquivo_pedidos(DateTimeInterface $d): string { return 'pedidos-' . $d->format('Y-m') . '.json'; }

/**
 * Produtos e regras do site, para conferir os pedidos no servidor. Lê assets/produtos.js e
 * assets/precos.js, que precisam manter um produto por linha, no formato atual.
 */
function catalogo(): array {
    $js = fn(string $f): string => (string) file_get_contents(dirname(__DIR__) . '/assets/' . $f);
    preg_match_all("/^\s*\{ f: '([^']+)', n: '([^']+)', c: '[^']+', v: '([^']+)'/m", $js('produtos.js'), $ps, PREG_SET_ORDER);
    preg_match_all("/^\s*'([a-z0-9-]+)': \[([\d.]+), (\d+)\]/m", $txt = $js('precos.js'), $vs, PREG_SET_ORDER);
    if (!$ps || !$vs || !preg_match('/descontoCaixa: ([\d.]+)/', $txt, $de) || !preg_match('/entregaGratis: ([\d.]+)/', $txt, $mi)) {
        throw new Erro('Não foi possível ler o catálogo.');
    }
    $d = ler_json('site.json', VAZIO);
    $precos = $d['precos'];
    foreach ($vs as $v) $precos[$v[1]] ??= ['un' => (int) round((float) $v[2] * 100), 'cx' => (int) $v[3]];
    $l = [];
    foreach ($ps as $p) $l[$p[1]] = ['n' => $p[2], 'v' => $p[3]];
    foreach ($d['novos'] as $p) $l[$p['id']] = ['n' => $p['n'], 'v' => $p['v']];
    foreach ($l as $id => $p) $l[$id] = $p + ($precos[$id] ?? ['un' => 0, 'cx' => 0]);
    // Kits: soma das unidades, com o desconto do kit.
    preg_match_all("/^\s*\{ f: '([^']+)', n: '([^']+)', v: '([^']+)', desconto: ([\d.]+), itens: \[([^\]]+)\]/m", $txt, $ks, PREG_SET_ORDER);
    foreach ($ks as $k) {
        preg_match_all("/'([^']+)'/", $k[5], $ids);
        $un = array_map(fn($id) => $l[$id]['un'] ?? 0, $ids[1]);
        $valor = in_array(0, $un, true) ? 0 : (int) round(array_sum($un) * (100 - (float) $k[4]) / 100);
        $l[$k[1]] = ['n' => $k[2], 'v' => $k[3], 'un' => $valor, 'cx' => 0, 'kit' => count($un)];
    }
    return [$l, ['desconto' => (float) $de[1], 'minimo' => (int) round((float) $mi[1] * 100)]];
}

function preparar_pasta(): void {
    foreach ([PASTA, FOTOS, PASTA . '/sessoes'] as $p) {
        if (!is_dir($p) && !@mkdir($p, 0700, true) && !is_dir($p)) {
            throw new Erro('A hospedagem não deixou criar a pasta das fotos.');
        }
    }
    if (!is_file(PASTA . '/.htaccess')) {
        file_put_contents(PASTA . '/.htaccess', "Require all denied\n");
    }
}

function ler_json(string $nome, array $padrao): array {
    $arq = PASTA . '/' . $nome;
    if (!is_file($arq)) return $padrao;
    $d = json_decode((string) file_get_contents($arq), true);
    // Arquivo ilegível: parar, em vez de gravar por cima e perder o que havia.
    if (!is_array($d)) throw new Erro('Não foi possível ler os dados do painel.');
    return $d + $padrao;
}

function gravar_json(string $nome, array $d): void {
    $tmp = PASTA . '/' . $nome . '.' . bin2hex(random_bytes(4));
    $txt = json_encode($d, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    if (@file_put_contents($tmp, $txt) !== strlen($txt) || !rename($tmp, PASTA . '/' . $nome)) {
        @unlink($tmp);
        throw new Erro('Não foi possível salvar. Verifique o espaço da hospedagem.');
    }
    @chmod(PASTA . '/' . $nome, 0600);
}

/** Lê, altera e grava um arquivo sem que dois pedidos ao mesmo tempo se atropelem. */
function alterar(string $nome, array $padrao, callable $f): array {
    $trava = fopen(PASTA . '/trava', 'c');
    if (!$trava || !flock($trava, LOCK_EX)) throw new Erro('Tente novamente em instantes.');
    try {
        $d = $f(ler_json($nome, $padrao));
        gravar_json($nome, $d);
        return $d;
    } finally {
        fclose($trava);
    }
}

function para_saida(array $d): array {
    $d['fabrica'] = fotos_fabrica($d);
    foreach (['fotos', 'extras', 'precos'] as $k) $d[$k] = (object) $d[$k];
    return $d;
}

/** Fotos do carrossel da fábrica, na ordem. As "site-N" vêm com o site, em assets/img/fabrica. */
function fotos_fabrica(array $d): array {
    return ($d['fabrica'] ?? []) ?: ['site-1', 'site-2', 'site-3', 'site-4'];
}

/** Escreve a gramatura sempre do mesmo jeito: 0,5 litro vira "500 ml", 2000 ml vira "2 litros". */
function gramatura(string $numero, string $unidade): string {
    $numero = str_replace(',', '.', trim($numero));
    if (!preg_match('/^\d{1,6}(\.\d{1,3})?$/D', $numero) || !in_array($unidade, ['ml', 'l', 'g', 'kg'], true)) {
        throw new Erro('Digite a gramatura só com números, por exemplo 750 ou 1,5.');
    }
    $n = round((float) $numero * (in_array($unidade, ['l', 'kg'], true) ? 1000 : 1), 3);
    if ($n <= 0 || $n > 1000000) throw new Erro('Confira o número da gramatura.');
    $peso = in_array($unidade, ['g', 'kg'], true);
    $grande = $n >= 1000;
    $v = $grande ? $n / 1000 : $n;
    $txt = rtrim(rtrim(number_format($v, 3, ',', ''), '0'), ',');
    return $txt . ' ' . ($peso ? ($grande ? 'kg' : 'g') : ($grande ? ($v < 2 ? 'litro' : 'litros') : 'ml'));
}

/** Lê o preço digitado ("15,90", "15.90" ou "R$ 1.085,43") e a quantidade por caixa. Vazio: sob consulta / só por unidade. */
function preco_digitado(): array {
    $v = str_replace(['R$', ' '], '', texto('preco', 20, false, 'Preço'));
    if (str_contains($v, ',')) $v = str_replace(',', '.', str_replace('.', '', $v));
    elseif (preg_match('/^\d{1,3}(\.\d{3})+$/D', $v)) $v = str_replace('.', '', $v);
    if ($v !== '' && (!preg_match('/^\d{1,5}(\.\d{1,2})?$/D', $v) || (float) $v <= 0)) {
        throw new Erro('Confira o preço. Digite assim: 15,90.');
    }
    $cx = texto('cx', 6, false, 'Unidades por caixa');
    if ($cx !== '' && (!preg_match('/^\d{1,3}$/D', $cx) || (int) $cx < 2)) {
        throw new Erro('Confira as unidades por caixa. Use um número de 2 a 999 ou deixe vazio.');
    }
    return ['un' => (int) round((float) $v * 100), 'cx' => (int) $cx];
}

function gramatura_escolhida(): string {
    $v = texto('volume', 40, true, 'Gramatura');
    if (!preg_match('/^(\d+(?:,\d+)?) (ml|litros?|g|kg)$/D', $v, $m)
        || gramatura($m[1], $m[2][0] === 'l' ? 'l' : $m[2]) !== $v) {
        throw new Erro('Escolha uma gramatura da lista.');
    }
    return $v;
}

/** Só devolve o hash enquanto ele vale para o código publicado ou já usado. */
function senha_atual(): ?string {
    return ler_json('senha.json', ['hash' => null])['hash'];
}

function pode_ativar(): bool {
    return ler_json('senha.json', ['codigo' => null])['codigo'] !== (require __DIR__ . '/codigo.php');
}

/** Limite de tentativas: 8 erros em 15 minutos por endereço. */
function tentar(callable $confere): bool {
    $ip = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '');
    $ok = false;
    alterar('tentativas.json', [], function (array $t) use ($ip, $confere, &$ok) {
        $limite = time() - 900;
        $t = array_filter(array_map(
            fn($l) => array_values(array_filter($l, fn($q) => $q > $limite)), $t));
        if (count($t[$ip] ?? []) >= 8) {
            throw new Erro('Muitas tentativas. Espere 15 minutos e tente de novo.');
        }
        $ok = $confere();
        if ($ok) unset($t[$ip]); else $t[$ip][] = time();
        return $t;
    });
    return $ok;
}

function abrir_sessao(): void {
    session_save_path(PASTA . '/sessoes');
    ini_set('session.gc_maxlifetime', '28800');
    ini_set('session.gc_probability', '1');
    ini_set('session.gc_divisor', '50');
    ini_set('session.use_strict_mode', '1');
    $local = in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
    session_name('dukky_painel');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true,
        'samesite' => 'Strict', 'secure' => !$local]);
    session_start();
    $_SESSION['csrf'] ??= bin2hex(random_bytes(24));
    // Trocar a senha derruba quem estava conectado com a anterior.
    if (isset($_SESSION['dono']) && $_SESSION['dono'] !== hash('sha256', (string) senha_atual())) {
        unset($_SESSION['dono']);
    }
}

function conectado(): bool { return isset($_SESSION['dono']); }

function entrar(): void {
    session_regenerate_id(true);
    $_SESSION['dono'] = hash('sha256', (string) senha_atual());
    $_SESSION['csrf'] = bin2hex(random_bytes(24));
}

function limite_envio(): int {
    $b = function (string $v): int {
        $n = (int) $v;
        return $n * (['k' => 1024, 'm' => 1048576, 'g' => 1073741824][strtolower(substr(trim($v), -1))] ?? 1);
    };
    $post = $b((string) ini_get('post_max_size'));
    return min($b((string) ini_get('upload_max_filesize')), $post > 0 ? $post - 20000 : PHP_INT_MAX, 12 * 1048576);
}

function guardar_foto(?array $arq): string {
    if (!$arq || is_array($arq['error']) || $arq['error'] !== UPLOAD_ERR_OK) {
        throw new Erro('A foto não chegou inteira. Tente enviar de novo.');
    }
    if ($arq['size'] > limite_envio()) throw new Erro('A foto é grande demais.');
    $info = @getimagesize($arq['tmp_name']);
    $ext = $info ? (TIPOS[$info['mime']] ?? null) : null;
    if (!$ext || $info[0] > 5000 || $info[1] > 5000) throw new Erro('Envie uma foto JPG, PNG ou WebP.');
    $nome = bin2hex(random_bytes(12)) . '.' . $ext;
    if (!move_uploaded_file($arq['tmp_name'], FOTOS . '/' . $nome)) {
        throw new Erro('Não foi possível guardar a foto. Verifique o espaço da hospedagem.');
    }
    return $nome;
}

function texto(string $campo, int $max, bool $obrigatorio, string $rotulo): string {
    $v = $_POST[$campo] ?? '';
    $v = is_string($v) ? trim((string) preg_replace('/\s+/u', ' ', $v)) : '';
    if ($obrigatorio && $v === '') throw new Erro("Preencha o campo \"$rotulo\".");
    if (preg_match_all('/./us', $v) > $max) throw new Erro("O campo \"$rotulo\" está longo demais.");
    return $v;
}
