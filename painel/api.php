<?php
// Ações do painel. Todas exigem o token da sessão; as de conteúdo exigem senha.
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function responder(array $d, int $status = 200): never {
    http_response_code($status);
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    exit;
}

function id_produto(): string {
    $id = $_POST['id'] ?? '';
    if (!is_string($id) || !preg_match('/^[a-z0-9-]{1,40}$/D', $id)) throw new Erro('Produto não encontrado.');
    return $id;
}

try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') responder(['erro' => 'Pedido inválido.'], 405);
    preparar_pasta();
    abrir_sessao();
    if (!hash_equals($_SESSION['csrf'], (string) ($_SERVER['HTTP_X_TOKEN'] ?? ''))) {
        responder(['erro' => 'A página expirou. Recarregue e tente de novo.'], 403);
    }
    $acao = $_POST['acao'] ?? '';

    if ($acao === 'ativar') {
        $senha = (string) ($_POST['senha'] ?? '');
        if (strlen($senha) < 10 || strlen($senha) > 72) throw new Erro('A senha precisa ter de 10 a 72 caracteres.');
        if (!pode_ativar()) throw new Erro('Este código já foi usado.');
        $codigo = preg_replace('/[^A-Z0-9]/', '', strtoupper((string) ($_POST['codigo'] ?? '')));
        $impressao = require __DIR__ . '/codigo.php';
        if (!tentar(fn() => hash_equals($impressao, hash('sha256', $codigo)))) throw new Erro('Código de ativação incorreto.');
        alterar('senha.json', [], function (array $s) use ($senha, $impressao) {
            if (($s['codigo'] ?? null) === $impressao) throw new Erro('Este código já foi usado.');
            return ['hash' => password_hash($senha, PASSWORD_DEFAULT), 'codigo' => $impressao];
        });
        entrar();
        responder(['ok' => true]);
    }
    if ($acao === 'entrar') {
        $hash = senha_atual();
        if (!$hash || !tentar(fn() => password_verify((string) ($_POST['senha'] ?? ''), $hash))) throw new Erro('Senha incorreta.');
        entrar();
        responder(['ok' => true]);
    }
    if (!conectado()) responder(['erro' => 'Entre de novo com a sua senha.', 'sair' => true], 401);
    if ($acao === 'sair') {
        session_destroy();
        responder(['ok' => true]);
    }

    $novo = fn(array $d, string $id) => array_search($id, array_column($d['novos'], 'id'), true);
    $mudar = match ($acao) {
        'trocar' => function (array $d) use ($novo) {
            $local = $_POST['local'] ?? '';
            if (in_array($local, LOCAIS_FIXOS, true)) { $d['fotos'][$local] = guardar_foto($_FILES['foto'] ?? null); return $d; }
            $id = id_produto();
            $i = $novo($d, $id);
            $foto = guardar_foto($_FILES['foto'] ?? null);
            if ($i !== false) $d['novos'][$i]['foto'] = $foto; else $d['fotos']["produto:$id"] = $foto;
            return $d;
        },
        'original' => function (array $d) {
            $local = $_POST['local'] ?? '';
            unset($d['fotos'][in_array($local, LOCAIS_FIXOS, true) ? $local : 'produto:' . id_produto()]);
            return $d;
        },
        'extra' => function (array $d) {
            $id = id_produto();
            if (count($d['extras'][$id] ?? []) >= 8) throw new Erro('Cada produto pode ter até 8 fotos a mais.');
            $d['extras'][$id][] = guardar_foto($_FILES['foto'] ?? null);
            return $d;
        },
        'tirar-extra' => function (array $d) {
            $id = id_produto();
            $d['extras'][$id] = array_values(array_diff($d['extras'][$id] ?? [], [(string) ($_POST['foto'] ?? '')]));
            if (!$d['extras'][$id]) unset($d['extras'][$id]);
            return $d;
        },
        'produto' => function (array $d) use ($novo) {
            $p = ['n' => texto('nome', 80, true, 'Nome'), 'c' => texto('categoria', 40, true, 'Categoria'),
                'v' => texto('volume', 40, true, 'Conteúdo'), 'd' => texto('descricao', 400, false, 'Descrição')];
            if (($_POST['id'] ?? '') !== '') {
                $i = $novo($d, id_produto());
                if ($i === false) throw new Erro('Produto não encontrado.');
                $d['novos'][$i] = $p + $d['novos'][$i];
                return $d;
            }
            if (count($d['novos']) >= 200) throw new Erro('Limite de produtos atingido.');
            $d['novos'][] = ['id' => 'novo-' . bin2hex(random_bytes(6)), 'foto' => guardar_foto($_FILES['foto'] ?? null)] + $p;
            return $d;
        },
        'excluir' => function (array $d) use ($novo) {
            $id = id_produto();
            $i = $novo($d, $id);
            if ($i === false) throw new Erro('Produto não encontrado.');
            array_splice($d['novos'], $i, 1);
            unset($d['extras'][$id]);
            return $d;
        },
        default => throw new Erro('Pedido inválido.'),
    };
    responder(['ok' => true, 'dados' => para_saida(alterar('site.json', VAZIO, $mudar))]);
} catch (Erro $e) {
    responder(['erro' => $e->getMessage()], 400);
} catch (Throwable $e) {
    error_log('painel: ' . $e->getMessage());
    responder(['erro' => 'Algo deu errado. Tente de novo.'], 500);
}
