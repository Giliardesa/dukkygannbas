<?php
require __DIR__ . '/lib.php';
header('Cache-Control: no-store');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; frame-ancestors 'none'");
$erro = null;
$tela = 'erro';
try {
    preparar_pasta();
    abrir_sessao();
    $tela = conectado() ? 'painel' : (pode_ativar() ? 'ativar' : 'entrar');
    if ($tela === 'ativar' && senha_atual() && !isset($_GET['ativar'])) $tela = 'entrar';
    $dados = $tela === 'painel' ? para_saida(ler_json('site.json', VAZIO)) : null;
} catch (Erro $e) {
    $erro = $e->getMessage();
    $tela = 'erro';
}
$cfg = ['token' => $_SESSION['csrf'] ?? '', 'limite' => limite_envio(), 'dados' => $dados ?? null];
?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Painel do site · Dukky Gannbas</title>
<link rel="icon" href="../assets/favicon.png">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="painel.css?v=7">
</head>
<body data-tela="<?= $tela ?>">
<script type="application/json" id="cfg"><?= json_encode($cfg, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
<header class="topo"><div class="larg">
  <img src="../assets/logo.svg" alt="Dukky Gannbas" width="140" height="40">
  <strong>Painel do site</strong>
<?php if ($tela === 'painel'): ?>
  <a class="bt" href="../" target="_blank" rel="noopener">Ver o site</a>
  <button class="bt" id="sair" type="button">Sair</button>
<?php endif ?>
</div></header>

<?php if ($tela === 'erro'): ?>
<main class="caixa"><h1>O painel não abriu</h1><p><?= htmlspecialchars((string) $erro) ?></p></main>
<?php elseif ($tela !== 'painel'): ?>
<main class="caixa">
  <form id="acesso" data-acao="<?= $tela ?>">
<?php if ($tela === 'ativar'): ?>
    <h1>Criar a sua senha</h1>
    <p>Digite o código de ativação que você recebeu e escolha uma senha para o painel.</p>
    <label>Código de ativação<input name="codigo" required autocomplete="off" autocapitalize="characters"></label>
    <label>Nova senha (mínimo de 10 caracteres)<input name="senha" type="password" required minlength="10" maxlength="72" autocomplete="new-password"></label>
    <label>Repita a senha<input name="repete" type="password" required autocomplete="new-password"></label>
    <button class="bt cheio">Criar senha e entrar</button>
<?php else: ?>
    <h1>Entrar no painel</h1>
    <label>Senha<input name="senha" type="password" required autocomplete="current-password" autofocus></label>
    <button class="bt cheio">Entrar</button>
<?php endif ?>
    <p class="aviso" role="alert" hidden></p>
  </form>
</main>
<?php else: ?>
<main class="larg">
  <div class="abas" role="group" aria-label="Partes do painel"><button type="button" data-aba="" aria-pressed="true">Produtos e fotos</button><button type="button" data-aba="relatorios" aria-pressed="false">Relatórios</button></div>
  <div id="abaSite">
  <section>
    <h1>Fotos das seções</h1>
    <p>Toque em “Trocar foto” para escolher outra. A mudança aparece no site assim que você salvar.</p>
    <div class="grade grandes" id="secoes"></div>
  </section>
  <section>
    <div class="linha"><h2>Fotos da fábrica</h2><button class="bt cheio" id="fabNova" type="button">+ Adicionar fotos</button></div>
    <p>Aparecem em carrossel na seção Sobre a fábrica, nesta ordem. Use fotos em pé, de 1080 x 1350 px.</p>
    <div class="grade" id="fabrica"></div>
  </section>
  <section>
    <h2>Destaques</h2>
    <p>Aparecem primeiro no site, na fileira da gramatura deles e nesta ordem. Para mudar, escolha a posição de cada um.</p>
    <div id="destaques"></div>
  </section>
  <section>
    <div class="linha"><h2>Produtos</h2><button class="bt cheio" id="novo" type="button">+ Adicionar produto</button></div>
    <div class="filtros">
      <label>Procurar produto<input id="busca" type="search" placeholder="Ex.: eucalipto"></label>
      <label>Categoria<select id="fCat"></select></label>
      <label>Gramatura<select id="fGram"></select></label>
    </div>
    <label class="marca"><input id="fDest" type="checkbox"> Mostrar só os destaques</label>
    <label class="marca"><input id="fSem" type="checkbox"> Mostrar só os produtos sem preço</label>
    <label class="marca"><input id="fOculto" type="checkbox"> Mostrar só os ocultos</label>
    <p id="quantos" aria-live="polite"></p>
    <div id="produtos"></div>
  </section>
  <section id="excluidos" hidden>
    <h2>Produtos excluídos</h2>
    <p>Não aparecem no site. Se mudar de ideia, toque em “Voltar ao site”.</p>
    <div class="grade" id="listaExcluidos"></div>
  </section>
  <section id="cadastros">
    <h2>Categorias e gramaturas</h2>
    <p>São as opções que aparecem no cadastro do produto. Só dá para apagar as que você criou e que nenhum produto usa.</p>
    <div class="duas">
      <div class="quadro"><h3>Categorias</h3><ul id="listaCat"></ul><div class="cad" data-tipo="categoria"></div></div>
      <div class="quadro"><h3>Gramaturas</h3><ul id="listaGram"></ul><div class="cad" data-tipo="gramatura"></div></div>
    </div>
  </section>
  </div>
  <div id="abaRel" hidden>
  <section>
    <div class="linha"><h1>Relatório de produtos</h1><button class="bt cheio" id="baixarProdutos" type="button">Baixar em Excel</button></div>
    <p>Todos os produtos, com categoria, gramatura, preços, unidades por caixa e situação no site.</p>
  </section>
  <section>
    <div class="linha"><h2>Relatório de pedidos</h2><button class="bt cheio" id="baixarPedidos" type="button" disabled>Baixar em Excel</button></div>
    <p>Pedidos em que o cliente tocou em “Enviar pedido pelo WhatsApp”. Isso não garante que a venda foi fechada: confira pelo número do pedido na conversa.</p>
    <div class="filtros datas"><label>De<input id="pedDe" type="date"></label><label>Até<input id="pedAte" type="date"></label></div>
    <p id="pedResumo" aria-live="polite"></p>
    <div id="pedLista"></div>
  </section>
  </div>
</main>

<dialog id="janela">
  <form id="editor">
    <h2 id="jTitulo"></h2>
    <p id="jDica"></p>
    <div id="jFoto">
      <label class="bt escolher"><span>Escolher foto</span><input id="arquivo" type="file" accept="image/jpeg,image/png,image/webp"></label>
      <div class="previa" id="previa" hidden></div>
      <div id="fundo" hidden>
        <label class="marca"><input id="tirarFundo" type="checkbox"> Tirar o fundo liso da foto</label>
        <label id="forcaL">Intensidade<input id="forca" type="range" min="10" max="90" value="36"></label>
      </div>
    </div>
    <div id="jCampos">
      <label>Nome do produto<input name="nome" maxlength="80"></label>
      <label>Categoria<select name="categoria"></select></label>
      <details class="nova"><summary>Não achou? Cadastrar outra categoria</summary><div class="cad" data-tipo="categoria" data-campo="categoria"></div></details>
      <label>Gramatura<select name="volume"></select></label>
      <details class="nova"><summary>Não achou? Cadastrar outra gramatura</summary><div class="cad" data-tipo="gramatura" data-campo="volume"></div></details>
      <label>Descrição<textarea name="descricao" maxlength="400" rows="3"></textarea></label>
    </div>
    <div id="jPreco">
      <div class="campos">
        <label>Preço da unidade (R$)<input name="preco" inputmode="decimal" autocomplete="off" maxlength="20" placeholder="Ex.: 15,90"></label>
        <label>Unidades por caixa<input name="cx" inputmode="numeric" autocomplete="off" maxlength="3" placeholder="Ex.: 12"></label>
      </div>
      <p id="jConta" aria-live="polite"></p>
    </div>
    <p class="aviso" role="alert" id="jErro" hidden></p>
    <div class="linha fim"><button class="bt" type="button" id="cancelar">Cancelar</button><button class="bt cheio" id="salvar">Salvar no site</button></div>
  </form>
</dialog>
<div id="recado" role="status" hidden></div>
<script src="../assets/produtos.js?v=11"></script>
<script src="../assets/precos.js?v=3"></script>
<?php endif ?>
<?php if ($tela !== 'erro'): ?><?php if ($tela === 'painel'): ?><script src="relatorios.js?v=1"></script><?php endif ?><script src="painel.js?v=9"></script><?php endif ?>
</body>
</html>
