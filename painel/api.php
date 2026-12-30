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

    if ($acao === 'pedidos') {
        $fuso = new DateTimeZone('America/Sao_Paulo');
        $data = function (string $campo) use ($fuso): DateTimeImmutable {
            $v = (string) ($_POST[$campo] ?? '');
            $d = DateTimeImmutable::createFromFormat('!Y-m-d', $v, $fuso);
            if (!$d || $d->format('Y-m-d') !== $v) throw new Erro('Escolha as duas datas.');
            return $d;
        };
        [$de, $ate] = [$data('de'), $data('ate')->modify('+1 day')];
        if ($de >= $ate) throw new Erro('A data inicial precisa vir antes da final.');
        if ($de->modify('+5 years') < $ate) throw new Erro('Escolha um período de até 5 anos.');
        $l = [];
        for ($m = $de->modify('first day of this month'); $m < $ate; $m = $m->modify('+1 month')) {
            foreach (ler_json(arquivo_pedidos($m), []) as $c => $p) {
                if ($p['t'] >= $de->getTimestamp() && $p['t'] < $ate->getTimestamp()) $l[] = ['c' => (string) $c] + $p;
            }
        }
        usort($l, fn($a, $b) => $b['t'] <=> $a['t']);
        responder(['ok' => true, 'pedidos' => $l]);
    }
    if ($acao === 'apagar-pedido') {
        $c = (string) ($_POST['codigo'] ?? '');
        $quando = (new DateTimeImmutable('@' . (int) ($_POST['quando'] ?? 0)))->setTimezone(new DateTimeZone('America/Sao_Paulo'));
        alterar(arquivo_pedidos($quando), [], function (array $l) use ($c) {
            if (!isset($l[$c])) throw new Erro('Pedido não encontrado. Recarregue a página.');
            unset($l[$c]);
            return $l;
        });
        responder(['ok' => true]);
    }

    $novo = fn(array $d, string $id) => array_search($id, array_column($d['novos'], 'id'), true);
    $cadastrado = null;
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
                'v' => gramatura_escolhida(), 'd' => texto('descricao', 400, false, 'Descrição')];
            if (($_POST['id'] ?? '') !== '') {
                $i = $novo($d, id_produto());
                if ($i === false) throw new Erro('Produto não encontrado.');
                $d['novos'][$i] = $p + $d['novos'][$i];
                $d['precos'][$d['novos'][$i]['id']] = preco_digitado();
                return $d;
            }
            if (count($d['novos']) >= 200) throw new Erro('Limite de produtos atingido.');
            $id = 'novo-' . bin2hex(random_bytes(6));
            $d['precos'][$id] = preco_digitado();
            $d['novos'][] = ['id' => $id, 'foto' => guardar_foto($_FILES['foto'] ?? null)] + $p;
            return $d;
        },
        'preco' => function (array $d) {
            $id = id_produto();
            if (count($d['precos']) >= 500 && !isset($d['precos'][$id])) throw new Erro('Limite de preços atingido.');
            $d['precos'][$id] = preco_digitado();
            return $d;
        },
        // O produto sai do site, mas fica guardado: dá para voltar atrás no painel.
        'excluir' => function (array $d) {
            $id = id_produto();
            if (count($d['excluidos']) >= 500) throw new Erro('Limite de produtos excluídos atingido.');
            $d['excluidos'] = array_values(array_unique([...$d['excluidos'], $id]));
            $d['destaques'] = array_values(array_diff($d['destaques'], [$id]));
            $d['ocultos'] = array_values(array_diff($d['ocultos'], [$id]));
            return $d;
        },
        // Oculto: some do site, mas continua na lista do painel, com preço, fotos e destaque.
        'ocultar' => function (array $d) {
            $id = id_produto();
            $l = array_values(array_diff($d['ocultos'], [$id]));
            if (($_POST['ligar'] ?? '') === '1') $l[] = $id;
            if (count($l) > 500) throw new Erro('Limite de produtos ocultos atingido.');
            $d['ocultos'] = $l;
            return $d;
        },
        'restaurar' => function (array $d) {
            $d['excluidos'] = array_values(array_diff($d['excluidos'], [id_produto()]));
            return $d;
        },
        'destacar' => function (array $d) {
            $id = id_produto();
            $l = $d['destaques'];
            if (($_POST['ligar'] ?? '') !== '1') {
                $l = array_values(array_diff($l, [$id]));
            } elseif (!in_array($id, $l, true)) {
                if (count($l) >= 300) throw new Erro('Limite de destaques atingido.');
                $l[] = $id;
            }
            $d['destaques'] = $l;
            return $d;
        },
        'ordenar-destaques' => function (array $d) {
            $l = explode(',', (string) ($_POST['ordem'] ?? ''));
            [$a, $b] = [$l, $d['destaques']];
            sort($a);
            sort($b);
            if ($a !== $b) throw new Erro('Os destaques mudaram em outra tela. Recarregue a página.');
            $d['destaques'] = $l;
            return $d;
        },
        'fab-adicionar' => function (array $d) {
            $l = fotos_fabrica($d);
            if (count($l) >= 20) throw new Erro('O carrossel pode ter até 20 fotos.');
            $l[] = guardar_foto($_FILES['foto'] ?? null);
            $d['fabrica'] = $l;
            return $d;
        },
        'fab-trocar', 'fab-tirar', 'fab-mover' => function (array $d) use ($acao) {
            $l = fotos_fabrica($d);
            $i = array_search((string) ($_POST['qual'] ?? ''), $l, true);
            if ($i === false) throw new Erro('Esta foto não está mais no carrossel. Recarregue a página.');
            if ($acao === 'fab-trocar') {
                $l[$i] = guardar_foto($_FILES['foto'] ?? null);
            } elseif ($acao === 'fab-tirar') {
                if (count($l) < 2) throw new Erro('O carrossel precisa ter pelo menos uma foto. Use "Trocar foto".');
                array_splice($l, $i, 1);
            } else {
                $j = $i + (($_POST['para'] ?? '') === 'antes' ? -1 : 1);
                if (isset($l[$j])) [$l[$i], $l[$j]] = [$l[$j], $l[$i]];
            }
            $d['fabrica'] = $l;
            return $d;
        },
        'cadastrar' => function (array $d) use (&$cadastrado) {
            $cat = ($_POST['tipo'] ?? '') === 'categoria';
            $lista = $cat ? 'categorias' : 'gramaturas';
            $cadastrado = $cat ? texto('valor', 40, true, 'Categoria')
                : gramatura(texto('valor', 12, true, 'Gramatura'), (string) ($_POST['unidade'] ?? ''));
            foreach ($d[$lista] as $x) {
                if (mb_strtolower($x) === mb_strtolower($cadastrado)) { $cadastrado = $x; return $d; }
            }
            if (count($d[$lista]) >= 60) throw new Erro('Limite de cadastros atingido.');
            $d[$lista][] = $cadastrado;
            return $d;
        },
        'descadastrar' => function (array $d) {
            [$lista, $campo] = ($_POST['tipo'] ?? '') === 'categoria' ? ['categorias', 'c'] : ['gramaturas', 'v'];
            $v = (string) ($_POST['valor'] ?? '');
            if (in_array($v, array_column($d['novos'], $campo), true)) throw new Erro('Há produtos usando este cadastro, no site ou entre os excluídos.');
            $d[$lista] = array_values(array_diff($d[$lista], [$v]));
            return $d;
        },
        default => throw new Erro('Pedido inválido.'),
    };
    $dados = para_saida(alterar('site.json', VAZIO, $mudar));
    responder(['ok' => true, 'dados' => $dados, 'cadastrado' => $cadastrado]);
} catch (Erro $e) {
    responder(['erro' => $e->getMessage()], 400);
} catch (Throwable $e) {
    error_log('painel: ' . $e->getMessage());
    responder(['erro' => 'Algo deu errado. Tente de novo.'], 500);
}
