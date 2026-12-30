(() => {
const $ = (s) => document.querySelector(s);
const cfg = JSON.parse($('#cfg').textContent);

async function enviar(acao, campos = {}) {
  const f = new FormData();
  f.set('acao', acao);
  for (const [k, v] of Object.entries(campos)) if (v instanceof Blob) f.set(k, v, 'foto'); else f.set(k, v);
  let r, d;
  try {
    r = await fetch('api.php', { method: 'POST', body: f, headers: { 'X-Token': cfg.token } });
    d = await r.json();
  } catch { throw new Error('Sem resposta do site. Verifique a internet e tente de novo.'); }
  if (d.sair) { location.reload(); }
  if (!r.ok) throw new Error(d.erro || 'Algo deu errado. Tente de novo.');
  return d;
}
const mostrarErro = (el, msg) => { el.textContent = msg || ''; el.hidden = !msg; };

/* -------- entrada -------- */
const acesso = $('#acesso');
if (acesso) {
  const c = acesso.elements;
  const doLink = new URLSearchParams(location.hash.slice(1)).get('codigo');
  if (c.codigo && doLink) { c.codigo.value = doLink; history.replaceState(null, '', location.pathname + location.search); }
  acesso.addEventListener('submit', async (e) => {
    e.preventDefault();
    const av = acesso.querySelector('.aviso'), b = acesso.querySelector('.bt');
    if (c.repete && c.repete.value !== c.senha.value) return mostrarErro(av, 'As duas senhas não são iguais.');
    b.disabled = true; mostrarErro(av);
    try {
      await enviar(acesso.dataset.acao, { senha: c.senha.value, codigo: c.codigo?.value || '' });
      location.replace(location.pathname);
    } catch (x) { mostrarErro(av, x.message); b.disabled = false; }
  });
  return;
}

/* -------- lista -------- */
let D = cfg.dados;
const BASE = window.DUKKY_PRODUTOS;
const IMG = '../assets/img/';
const url = (f) => 'foto.php?f=' + f;
// lado: maior lado da foto pronta. recorte: fica sobre o fundo do site. exige: só funciona sem fundo.
const SECOES = [
  { local: 'inicio', n: 'Início (computador)', o: 'grupo.webp', lado: 3000, recorte: true, exige: true, dica: 'Foto de todos os produtos juntos, deitada e sem fundo (PNG transparente).' },
  { local: 'inicio-celular', n: 'Início (celular)', o: 'grupo-m.webp', lado: 2400, recorte: true, exige: true, dica: 'Foto de todos os produtos juntos, em pé e sem fundo (PNG transparente).' },
  { local: 'qualidade', n: 'Qualidade', o: 'eucalipto-cena.jpg', lado: 1600, dica: 'Foto ao lado das três frases. Fotos quadradas ou em pé ficam melhores.' },
];
const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
const botao = (txt, cls, onclick) => el('button', { type: 'button', className: 'bt leve ' + cls, textContent: txt, onclick });

/* -------- preços: o do painel vale no lugar do da tabela do site -------- */
const preco = (id) => window.DUKKY_PRECO(id, D.precos);
const dinheiro = (c) => (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const DESC = window.DUKKY_COMPRA.descontoCaixa;
const contaCaixa = (un, cx) => `Caixa com ${cx}: R$ ${dinheiro(Math.round(un * cx * (100 - DESC) / 100))}, já com ${DESC}% de desconto`;
function linhaPreco(id) {
  const v = preco(id);
  if (!v.un) return el('p', { className: 'preco sem', textContent: 'Sem preço (no site: “Preço sob consulta”)' });
  return el('p', { className: 'preco', textContent: 'R$ ' + dinheiro(v.un) }, el('small', { textContent: v.cx ? contaCaixa(v.un, v.cx) : 'Vendido só por unidade' }));
}

let tempo;
function recado(txt) { const r = $('#recado'); r.textContent = txt; r.hidden = false; clearTimeout(tempo); tempo = setTimeout(() => (r.hidden = true), 5000); }
async function direto(pergunta, acao, campos, ok) {
  if (!confirm(pergunta)) return;
  try { D = (await enviar(acao, campos)).dados; listar(); recado(ok); } catch (x) { recado(x.message); }
}

function cartao(nome, sub, foto, trocada, alvo, cfgFoto, produto) {
  const acoes = el('div', { className: 'acoes' }, botao('Trocar foto', '', () => abrir({ titulo: 'Trocar foto: ' + nome, acao: 'trocar', campos: alvo, ok: 'Foto trocada no site.', ...cfgFoto })));
  if (trocada) acoes.append(botao('Voltar à foto original', '', () => direto('Voltar à foto original de ' + nome + '?', 'original', alvo, 'Foto original de volta no site.')));
  const c = el('article', { className: 'item' }, el('div', { className: 'foto' }, el('img', { src: foto, alt: '', loading: 'lazy' })), el('h3', { textContent: nome }), el('small', { textContent: sub }));
  if (trocada) c.append(el('span', { className: 'selo', textContent: 'Foto trocada' }));
  if (produto) {
    c.append(linhaPreco(produto.id));
    acoes.prepend(botao('Alterar preço', '', () => abrir({ titulo: 'Preço: ' + nome + ' (' + produto.v + ')', acao: 'preco', campos: alvo, preco: produto.id, semFoto: true, ok: 'Preço atualizado no site.' })));
    const oculto = D.ocultos.includes(produto.id);
    c.classList.toggle('oculto', oculto);
    if (oculto) c.append(el('span', { className: 'selo fora', textContent: 'Oculto: não aparece no site' }));
    const bo = botao(oculto ? 'Mostrar no site' : 'Ocultar do site', '', async () => {
      bo.disabled = true;
      try { D = (await enviar('ocultar', { ...alvo, ligar: oculto ? '' : '1' })).dados; listar(); recado(nome + (oculto ? ' voltou a aparecer no site.' : ' não aparece mais no site.')); } catch (x) { bo.disabled = false; recado(x.message); }
    });
    const dest = D.destaques.includes(produto.id);
    if (dest) c.append(el('span', { className: 'selo dest', textContent: '★ Destaque' }));
    const bd = botao(dest ? '★ Tirar do destaque' : '☆ Marcar como destaque', '', async () => {
      bd.disabled = true;
      try { D = (await enviar('destacar', { ...alvo, ligar: dest ? '' : '1' })).dados; listar(); recado(nome + (dest ? ' saiu dos destaques.' : ' agora é destaque no site.')); } catch (x) { bd.disabled = false; recado(x.message); }
    });
    acoes.prepend(bd);
    const ex = D.extras[produto.id] || [];
    if (ex.length) c.append(el('div', { className: 'mini' }, ...ex.map((f) => {
      const b = el('button', { type: 'button', textContent: '×', onclick: () => direto('Tirar esta foto de ' + nome + '?', 'tirar-extra', { id: produto.id, foto: f }, 'Foto retirada do site.') });
      b.setAttribute('aria-label', 'Tirar foto');
      return el('div', {}, el('img', { src: url(f), alt: '' }), b);
    })));
    acoes.append(botao('Adicionar mais uma foto', '', () => abrir({ titulo: 'Mais uma foto: ' + nome, acao: 'extra', campos: alvo, ok: 'Foto adicionada ao produto.', ...cfgFoto, dica: 'Ela aparece quando a pessoa abre os detalhes do produto.' })));
    if (produto.novo) acoes.append(botao('Editar texto', '', () => abrir({ titulo: 'Editar produto', acao: 'produto', campos: alvo, produto: produto.novo, preco: produto.id, semFoto: true, ok: 'Produto atualizado no site.' })));
    acoes.append(bo);
    acoes.append(botao('Excluir produto', 'perigo', () => direto('Excluir ' + nome + ' (' + produto.v + ') do site?', 'excluir', alvo, 'Produto excluído do site. Ele está em Produtos excluídos, no fim da página.')));
  }
  c.append(acoes);
  return c;
}
function cartaoExcluido(p) {
  return el('article', { className: 'item' }, el('div', { className: 'foto' }, el('img', { src: p.img, alt: '', loading: 'lazy' })), el('h3', { textContent: p.n }), el('small', { textContent: p.c + ' · ' + p.v }),
    el('div', { className: 'acoes' }, botao('Voltar ao site', '', async (e) => {
      e.target.disabled = true;
      try { D = (await enviar('restaurar', { id: p.id })).dados; listar(); recado(p.n + ' voltou ao site.'); } catch (x) { e.target.disabled = false; recado(x.message); }
    })));
}
const FOTO_FABRICA = { lado: 1600, dica: 'Use foto em pé, de 1080 x 1350 px. Em outro formato, ela aparece inteira, com as sobras desfocadas.' };
function cartaoFabrica(f, i, todas) {
  const nome = 'foto ' + (i + 1) + ' da fábrica';
  const mover = (txt, para, trava) => Object.assign(botao(txt, '', async () => {
    try { D = (await enviar('fab-mover', { qual: f, para })).dados; listar(); } catch (x) { recado(x.message); }
  }), { disabled: trava });
  const acoes = el('div', { className: 'acoes' }, botao('Trocar foto', '', () => abrir({ titulo: 'Trocar a ' + nome, acao: 'fab-trocar', campos: { qual: f }, ok: 'Foto trocada no site.', ...FOTO_FABRICA })));
  if (todas.length > 1) acoes.append(
    el('div', { className: 'ordem' }, mover('← Antes', 'antes', !i), mover('Depois →', 'depois', i === todas.length - 1)),
    botao('Tirar do carrossel', 'perigo', () => direto('Tirar a ' + nome + ' do site?', 'fab-tirar', { qual: f }, 'Foto retirada do site.')));
  return el('article', { className: 'item' }, el('div', { className: 'foto' }, el('img', { src: f.startsWith('site-') ? IMG + 'fabrica/' + f + '.webp' : url(f), alt: '', loading: 'lazy' })), el('h3', { textContent: 'Foto ' + (i + 1) }), acoes);
}

/* -------- categorias e gramaturas -------- */
const TAM = window.DUKKY_TAMANHOS;
const excluido = (p) => D.excluidos.includes(p.f || p.id);
const todosProdutos = () => [...BASE, ...D.novos].filter((p) => !excluido(p));
const alfabetica = (a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' });
const usadas = (tipo) => new Set(todosProdutos().flatMap((p) => (tipo === 'categoria' ? [p.c] : TAM.lista(p.v))));
const opcoes = (tipo) => (tipo === 'categoria'
  ? [...new Set([...usadas(tipo), ...D.categorias])].sort(alfabetica)
  : [...new Set([...usadas(tipo), ...D.gramaturas])].sort((a, b) => TAM.valor(a) - TAM.valor(b)));
function preencher(sel, tipo, vazio) {
  const v = sel.value, l = opcoes(tipo);
  sel.replaceChildren(el('option', { value: '', textContent: vazio }), ...l.map((o) => el('option', { value: o, textContent: o })));
  sel.value = l.includes(v) ? v : '';
}
function listarCadastros() {
  for (const [tipo, lista, onde] of [['categoria', 'categorias', '#listaCat'], ['gramatura', 'gramaturas', '#listaGram']]) {
    const uso = usadas(tipo);
    $(onde).replaceChildren(...opcoes(tipo).map((o) => {
      const li = el('li', { textContent: o });
      if (D[lista].includes(o) && !uso.has(o)) {
        const b = el('button', { type: 'button', textContent: '×', onclick: () => direto('Apagar "' + o + '" da lista?', 'descadastrar', { tipo, valor: o }, 'Cadastro apagado.') });
        b.setAttribute('aria-label', 'Apagar ' + o);
        li.append(b);
      }
      return li;
    }));
    preencher($(tipo === 'categoria' ? '#fCat' : '#fGram'), tipo, 'Todas');
    preencher($('#editor').elements[tipo === 'categoria' ? 'categoria' : 'volume'], tipo, 'Escolha…');
  }
}
/* o mesmo mini-formulário aparece no fim da página e dentro do cadastro do produto */
document.querySelectorAll('.cad').forEach((cx) => {
  const tipo = cx.dataset.tipo, ehCat = tipo === 'categoria';
  const valor = el('input', { type: 'text', maxLength: ehCat ? 40 : 10, inputMode: ehCat ? 'text' : 'decimal', placeholder: ehCat ? 'Ex.: Piscina' : 'Ex.: 750' });
  const un = el('select', {}, ...[['ml', 'ml'], ['l', 'litros'], ['g', 'gramas'], ['kg', 'kg']].map(([value, textContent]) => el('option', { value, textContent })));
  const av = el('p', { className: 'aviso', hidden: true });
  const b = botao('Cadastrar', '', async () => {
    const v = valor.value.trim();
    if (!v) return mostrarErro(av, ehCat ? 'Digite o nome da categoria.' : 'Digite o número da gramatura.');
    const igual = ehCat && opcoes(tipo).find((o) => tirarAcento(o) === tirarAcento(v));
    b.disabled = true; mostrarErro(av);
    try {
      let certo = igual;
      if (!igual) { const antes = opcoes(tipo); const r = await enviar('cadastrar', { tipo, valor: v, unidade: un.value }); D = r.dados; certo = r.cadastrado; listar(); recado(antes.includes(certo) ? '"' + certo + '" já estava na lista.' : '"' + certo + '" cadastrada.'); }
      else recado('"' + certo + '" já estava na lista.');
      valor.value = '';
      if (cx.dataset.campo) { $('#editor').elements[cx.dataset.campo].value = certo; cx.parentNode.open = false; }
    } catch (x) { mostrarErro(av, x.message); } finally { b.disabled = false; }
  });
  valor.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); b.click(); } });
  cx.append(el('div', { className: 'campos' }, el('label', { textContent: ehCat ? 'Nova categoria' : 'Nova gramatura' }, valor), ...(ehCat ? [] : [el('label', { textContent: 'Unidade' }, un)]), b), av);
});

const FOTO_PRODUTO = { lado: 1400, recorte: true, dica: 'O ideal é uma foto em pé, com o produto inteiro e de frente.' };

/* -------- ordem dos destaques: vale dentro de cada gramatura -------- */
async function moverDestaque(grupo, de, para) {
  const g = grupo.map((p) => p.id), novo = [...g];
  novo.splice(para, 0, ...novo.splice(de, 1));
  /* os do grupo trocam de lugar entre si; os das outras gramaturas ficam onde estavam */
  const ordem = D.destaques.map((id) => (g.includes(id) ? novo.shift() : id));
  const travas = document.querySelectorAll('#destaques button, #destaques select');
  travas.forEach((x) => (x.disabled = true));
  try { D = (await enviar('ordenar-destaques', { ordem: ordem.join(',') })).dados; recado(grupo[de].n + ' agora é o ' + (para + 1) + 'º.'); } catch (x) { recado(x.message); }
  listarDestaques();
}
function listarDestaques() {
  const itens = D.destaques.map((id) => todosProdutos().find((p) => (p.f || p.id) === id && !D.ocultos.includes(id))).filter(Boolean).map((p) => ({ ...p, id: p.f || p.id }));
  const grams = [...new Set(itens.flatMap((p) => TAM.lista(p.v)))].sort((a, b) => TAM.valor(a) - TAM.valor(b));
  $('#destaques').replaceChildren(...grams.map((g) => {
    const grupo = itens.filter((p) => TAM.lista(p.v).includes(g));
    return el('div', { className: 'dq' }, el('h3', { textContent: g }), el('ol', {}, ...grupo.map((p, i) => {
      const t = D.fotos['produto:' + p.id];
      const pos = el('select', { onchange: () => moverDestaque(grupo, i, +pos.value) }, ...grupo.map((_, k) => el('option', { value: k, textContent: (k + 1) + 'º', selected: k === i })));
      pos.setAttribute('aria-label', 'Posição de ' + p.n);
      const seta = (txt, nome, para) => { const b = botao(txt, 'seta', () => moverDestaque(grupo, i, para)); b.disabled = para < 0 || para >= grupo.length; b.setAttribute('aria-label', nome + ' ' + p.n); return b; };
      return el('li', {}, pos, el('img', { src: p.foto ? url(p.foto) : t ? url(t) : IMG + 'cat/' + p.id + '.webp', alt: '' }), el('b', { textContent: p.n }), seta('↑', 'Subir', i - 1), seta('↓', 'Descer', i + 1));
    })));
  }));
  if (!grams.length) $('#destaques').append(el('p', { textContent: 'Nenhum destaque ainda. Na lista abaixo, toque em “Marcar como destaque” no produto que quiser.' }));
}

function listar() {
  listarDestaques();
  $('#secoes').replaceChildren(...SECOES.map((s) => cartao(s.n, s.dica, D.fotos[s.local] ? url(D.fotos[s.local]) : IMG + s.o, !!D.fotos[s.local], { local: s.local }, s)));
  $('#fabrica').replaceChildren(...D.fabrica.map(cartaoFabrica));
  listarCadastros();
  const q = tirarAcento($('#busca').value), cat = $('#fCat').value, gram = $('#fGram').value;
  const todos = [
    ...D.novos.map((p) => ({ ...p, novo: p, img: url(p.foto) })),
    ...BASE.map((p) => { const t = D.fotos['produto:' + p.f]; return { ...p, id: p.f, trocada: !!t, img: t ? url(t) : IMG + 'cat/' + p.f + '.webp' }; }),
  ].sort((a, b) => alfabetica(a.n, b.n) || TAM.valor(a.v) - TAM.valor(b.v));
  const itens = todos.filter((p) => !excluido(p) && tirarAcento(p.n + ' ' + p.c + ' ' + p.v).includes(q) && (!cat || p.c === cat) && (!gram || TAM.lista(p.v).includes(gram)) && (!$('#fDest').checked || D.destaques.includes(p.id)) && (!$('#fSem').checked || !preco(p.id).un) && (!$('#fOculto').checked || D.ocultos.includes(p.id)));
  const saiu = todos.filter(excluido);
  $('#excluidos').hidden = !saiu.length;
  $('#listaExcluidos').replaceChildren(...saiu.map(cartaoExcluido));
  $('#quantos').textContent = itens.length + (itens.length === 1 ? ' produto' : ' produtos') + ', por gramatura e em ordem alfabética';
  /* um grupo por gramatura, da menor para a maior, como no site */
  const grupo = (p) => (gram && TAM.lista(p.v).includes(gram) ? gram : TAM.lista(p.v)[0] || 'Sem gramatura');
  const grupos = [...new Set(itens.map(grupo))].sort((a, b) => TAM.valor(a) - TAM.valor(b));
  $('#produtos').replaceChildren(...grupos.map((g) => {
    const l = itens.filter((p) => grupo(p) === g);
    return el('div', { className: 'gtam' }, el('div', { className: 'gcab' }, el('h2', { textContent: g }), el('span', { textContent: l.length + (l.length === 1 ? ' produto' : ' produtos') })),
      el('div', { className: 'grade' }, ...l.map((p) => cartao(p.n, p.c + ' · ' + p.v, p.img, p.trocada, { id: p.id }, FOTO_PRODUTO, p))));
  }));
  if (!itens.length) $('#produtos').append(el('p', { textContent: 'Nenhum produto encontrado.' }));
}
const tirarAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* -------- preparo da foto -------- */
let T = null, orig = null, pronta = null, lote = [];

async function carregar(arq) {
  const im = new Image();
  im.src = URL.createObjectURL(arq);
  try { await im.decode(); } catch { throw new Error('Não consegui abrir esta foto. Use JPG, PNG ou WebP.'); } finally { URL.revokeObjectURL(im.src); }
  const k = Math.min(1, T.lado / Math.max(im.naturalWidth, im.naturalHeight));
  const c = el('canvas', { width: Math.max(1, Math.round(im.naturalWidth * k)), height: Math.max(1, Math.round(im.naturalHeight * k)) });
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  x.drawImage(im, 0, 0, c.width, c.height);
  return c;
}
function transparente(c) {
  const a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let n = 0;
  for (let i = 3; i < a.length; i += 4) if (a[i] < 20) n++;
  return n > a.length / 4 * .02;
}
/** Cor média da borda e quanto ela varia: borda uniforme = fundo liso. */
function borda(c) {
  const { width: w, height: h } = c, a = c.getContext('2d').getImageData(0, 0, w, h).data, px = [];
  const st = Math.max(1, Math.round((w + h) / 400));
  for (let i = 0; i < w; i += st) px.push(i, (h - 1) * w + i);
  for (let i = 0; i < h; i += st) px.push(i * w, i * w + w - 1);
  const m = [0, 1, 2].map((k) => { const v = px.map((p) => a[p * 4 + k]).sort((p, q) => p - q); return v[v.length >> 1]; });
  const longe = px.filter((p) => Math.hypot(a[p * 4] - m[0], a[p * 4 + 1] - m[1], a[p * 4 + 2] - m[2]) > 36).length / px.length;
  return { cor: m, lisa: longe < .2 };
}
/** Apaga, a partir da borda, tudo que tem a cor do fundo. O interior do produto não é tocado. */
function semFundo(c, forca) {
  const { width: w, height: h } = c;
  const s = el('canvas', { width: w, height: h }), x = s.getContext('2d');
  x.drawImage(c, 0, 0);
  const im = x.getImageData(0, 0, w, h), a = im.data, m = borda(c).cor;
  const fora = new Uint8Array(w * h), fila = new Int32Array(w * h);
  let ini = 0, fim = 0;
  const ver = (p) => {
    if (fora[p]) return;
    const i = p * 4;
    if (Math.hypot(a[i] - m[0], a[i + 1] - m[1], a[i + 2] - m[2]) < forca) { fora[p] = 1; fila[fim++] = p; }
  };
  for (let i = 0; i < w; i++) { ver(i); ver((h - 1) * w + i); }
  for (let i = 0; i < h; i++) { ver(i * w); ver(i * w + w - 1); }
  while (ini < fim) {
    const p = fila[ini++], px = p % w;
    if (px) ver(p - 1);
    if (px < w - 1) ver(p + 1);
    if (p >= w) ver(p - w);
    if (p < w * (h - 1)) ver(p + w);
  }
  for (let p = 0; p < w * h; p++) {
    if (fora[p]) { a[p * 4 + 3] = 0; continue; }
    const px = p % w;
    const v = (px && fora[p - 1]) + (px < w - 1 && fora[p + 1]) + (p >= w && fora[p - w]) + (p < w * (h - 1) && fora[p + w]);
    if (v) a[p * 4 + 3] = Math.round(a[p * 4 + 3] * (1 - v * .22));
  }
  x.putImageData(im, 0, 0);
  return s;
}
/** Corta as sobras transparentes para o produto encostar na base do quadro. */
function aparar(c) {
  const { width: w, height: h } = c, a = c.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  const s = el('canvas', { width: x1 - x0 + 1, height: y1 - y0 + 1 });
  s.getContext('2d').drawImage(c, -x0, -y0);
  return s;
}
async function arquivoFinal(c) {
  const temFundo = !transparente(c), max = Math.min(cfg.limite, 6e6);
  for (let k = 1; k > .2; k *= .8) {
    const s = k === 1 ? c : el('canvas', { width: Math.round(c.width * k), height: Math.round(c.height * k) });
    if (k < 1) s.getContext('2d').drawImage(c, 0, 0, s.width, s.height);
    let b = await new Promise((r) => s.toBlob(r, 'image/webp', .88));
    // O Safari não grava WebP e devolve PNG; sem transparência, o JPG fica bem menor.
    if (b?.type !== 'image/webp' && temFundo) b = await new Promise((r) => s.toBlob(r, 'image/jpeg', .88));
    if (b && b.size <= max) return b;
  }
  throw new Error('A foto é grande demais.');
}
function previa() {
  if (!orig) return;
  const tirar = $('#tirarFundo').checked;
  $('#forcaL').hidden = !tirar;
  let c = tirar ? semFundo(orig, +$('#forca').value) : orig;
  if (T.recorte && transparente(c)) c = aparar(c);
  pronta = c;
  $('#previa').hidden = !c;
  if (c) $('#previa').replaceChildren(c === orig ? copia(c) : c);
  mostrarErro($('#jErro'), !c ? 'A foto sumiu inteira. Diminua a intensidade.' : T.exige && !transparente(c) ? 'Esta foto precisa estar sem fundo, porque fica sobre a água.' : '');
  $('#salvar').disabled = !c || (T.exige && !transparente(c));
}
const copia = (c) => { const s = el('canvas', { width: c.width, height: c.height }); s.getContext('2d').drawImage(c, 0, 0); return s; };

/* -------- janela -------- */
const jan = $('#janela'), ed = $('#editor');
function abrir(t) {
  T = t; orig = pronta = null; lote = [];
  $('#arquivo').multiple = !!t.varias;
  document.querySelectorAll('.nova').forEach((n) => (n.open = false));
  $('#previa').classList.remove('varias');
  ed.reset();
  $('#jTitulo').textContent = t.titulo;
  $('#jDica').textContent = t.dica || '';
  $('#jFoto').hidden = !!t.semFoto;
  $('#previa').hidden = $('#fundo').hidden = true;
  $('#jCampos').hidden = t.acao !== 'produto';
  for (const n of ['nome', 'categoria', 'volume']) ed.elements[n].required = t.acao === 'produto';
  if (t.produto) for (const [n, k] of [['nome', 'n'], ['categoria', 'c'], ['volume', 'v'], ['descricao', 'd']]) ed.elements[n].value = t.produto[k];
  $('#jPreco').hidden = t.acao !== 'produto' && t.acao !== 'preco';
  if (t.preco) { const v = preco(t.preco); ed.elements.preco.value = v.un ? dinheiro(v.un) : ''; ed.elements.cx.value = v.cx || ''; }
  conta();
  $('.escolher span').textContent = t.varias ? 'Escolher fotos' : 'Escolher foto';
  $('#salvar').disabled = !t.semFoto;
  mostrarErro($('#jErro'));
  jan.showModal();
}
/* mostra o valor da caixa enquanto a pessoa digita */
function conta() {
  let v = ed.elements.preco.value.replace(/R\$|\s/g, '');
  if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
  const un = /^\d+(\.\d{1,2})?$/.test(v) ? Math.round(v * 100) : 0, cx = +ed.elements.cx.value;
  $('#jConta').textContent = !v ? 'Sem preço, o site mostra “Preço sob consulta”.' : !un ? '' : cx > 1 ? contaCaixa(un, cx) + '.' : 'Sem unidades por caixa, o site vende só por unidade.';
}
for (const n of ['preco', 'cx']) ed.elements[n].addEventListener('input', conta);
$('#arquivo').addEventListener('change', async (e) => {
  const arq = e.target.files[0];
  if (!arq) return;
  $('#salvar').disabled = true;
  try {
    if (T.varias) {
      mostrarErro($('#jErro'));
      lote = [];
      for (const a of e.target.files) lote.push(await carregar(a));
      $('#previa').classList.add('varias');
      $('#previa').replaceChildren(...lote);
      $('#previa').hidden = $('#salvar').disabled = !lote.length;
      return;
    }
    orig = await carregar(arq);
    const cheia = !transparente(orig);
    $('#fundo').hidden = !T.recorte || !cheia;
    $('#tirarFundo').checked = T.exige && cheia && borda(orig).lisa;
    $('.escolher span').textContent = 'Escolher outra foto';
    previa();
  } catch (x) { orig = pronta = null; $('#previa').hidden = $('#fundo').hidden = true; mostrarErro($('#jErro'), x.message); }
});
$('#tirarFundo').addEventListener('change', previa);
$('#forca').addEventListener('change', previa);
$('#cancelar').onclick = () => jan.close();
ed.addEventListener('submit', async (e) => {
  e.preventDefault();
  const b = $('#salvar'), alvo = T;
  b.disabled = true; b.textContent = 'Enviando…'; mostrarErro($('#jErro'));
  try {
    if (alvo.varias) {
      const total = lote.length;
      while (lote.length) {
        b.textContent = `Enviando ${total - lote.length + 1} de ${total}…`;
        D = (await enviar(alvo.acao, { foto: await arquivoFinal(lote[0]) })).dados;
        lote.shift().remove(); // o que já foi enviado sai da fila; se cair a internet, dá para continuar
      }
      listar(); jan.close(); recado(total === 1 ? 'Foto adicionada ao carrossel.' : total + ' fotos adicionadas ao carrossel.');
      return;
    }
    const campos = { ...alvo.campos };
    if (!alvo.semFoto) campos.foto = await arquivoFinal(pronta);
    if (alvo.acao === 'produto') for (const n of ['nome', 'categoria', 'volume', 'descricao']) campos[n] = ed.elements[n].value;
    if (!$('#jPreco').hidden) for (const n of ['preco', 'cx']) campos[n] = ed.elements[n].value;
    D = (await enviar(alvo.acao, campos)).dados;
    listar(); jan.close(); recado(alvo.ok);
  } catch (x) { mostrarErro($('#jErro'), x.message); } finally { b.disabled = false; b.textContent = 'Salvar no site'; }
});
$('#novo').onclick = () => abrir({ titulo: 'Adicionar produto', acao: 'produto', campos: {}, ok: 'Produto adicionado ao site.', ...FOTO_PRODUTO });
$('#fabNova').onclick = () => abrir({ titulo: 'Adicionar fotos da fábrica', acao: 'fab-adicionar', varias: true, ...FOTO_FABRICA, dica: 'Pode escolher várias de uma vez. ' + FOTO_FABRICA.dica });
for (const c of ['#busca', '#fCat', '#fGram', '#fDest', '#fSem', '#fOculto']) $(c).addEventListener('input', listar);
$('#sair').onclick = async () => { try { await enviar('sair'); } finally { location.reload(); } };
listar();
window.DUKKY_RELATORIOS({ $, el, botao, enviar, recado, produtos: () => [...BASE, ...D.novos].map((p) => {
  const id = p.f || p.id;
  return { ...p, ...preco(id), destaque: D.destaques.includes(id), situacao: excluido(p) ? 'Excluído' : D.ocultos.includes(id) ? 'Oculto' : 'No site' };
}).sort((a, b) => alfabetica(a.n, b.n) || TAM.valor(a.v) - TAM.valor(b.v)) });
})();
