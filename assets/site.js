(async () => {
const WA = '5531971799915';
const waLink = (t) => 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t || 'Olá! Vim pelo site da Dukky Gannbas e gostaria de uma cotação.');
const I = 'assets/img/';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* -------- fotos e produtos cadastrados no painel (sem painel, valem os do site) -------- */
const painel = await fetch('painel/dados.php', { cache: 'no-store', signal: AbortSignal.timeout?.(3000) }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
const fotos = painel.fotos || {}, extras = painel.extras || {};
const enviada = (f) => 'painel/foto.php?f=' + encodeURIComponent(f);
const V = '?v=8';
const foto = (f) => (fotos['produto:' + f] ? enviada(fotos['produto:' + f]) : I + 'cat/' + f + '.webp' + V);
const fora = new Set(painel.excluidos || []);
const P = [
  ...window.DUKKY_PRODUTOS.map((p) => ({ ...p, id: p.f, img: foto(p.f), cena: !fotos['produto:' + p.f] })),
  ...(painel.novos || []).map((p) => ({ ...p, img: enviada(p.foto) })),
].filter((p) => !fora.has(p.id));
if (fotos.qualidade) {
  const im = $('.qphoto img');
  /* o quadro acompanha o formato da foto enviada, para não cortar */
  im.addEventListener('load', () => { $('.qphoto').style.aspectRatio = clamp(im.naturalWidth / im.naturalHeight, .75, 1.6); });
  im.src = enviada(fotos.qualidade);
}

/* -------- carrossel da fábrica: troca só quando a pessoa toca ou arrasta -------- */
const fab = painel.fabrica?.length ? painel.fabrica : ['site-1', 'site-2', 'site-3', 'site-4'];
{
  const trilho = $('#fabTrilho'), alt = 'Fábrica da Dukky Gannbas em Santana do Paraíso';
  trilho.innerHTML = fab.map((f, i) => `<div class="fslide"><img src="${f.startsWith('site-') ? I + 'fabrica/' + f + '.webp' : enviada(f)}" alt="${esc(alt)}${fab.length > 1 ? ', foto ' + (i + 1) + ' de ' + fab.length : ''}" loading="lazy"></div>`).join('');
  /* foto fora do formato 1080x1350 aparece inteira, com as sobras preenchidas por ela mesma desfocada */
  trilho.querySelectorAll('img').forEach((im) => {
    const ver = () => { if (Math.abs(im.naturalWidth / im.naturalHeight - .8) > .06) { im.parentNode.classList.add('inteira'); im.parentNode.style.setProperty('--f', `url("${im.src}")`); } };
    if (im.complete && im.naturalWidth) ver(); else im.addEventListener('load', ver);
  });
  if (fab.length > 1) {
    const pontos = $('#fabPontos');
    pontos.innerHTML = fab.map((_, i) => `<button type="button" aria-label="Ver foto ${i + 1}"></button>`).join('');
    $('#fabNav').hidden = false;
    const atual = () => Math.round(trilho.scrollLeft / Math.max(1, trilho.clientWidth));
    const ir = (i) => trilho.scrollTo({ left: ((i + fab.length) % fab.length) * trilho.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
    const marcar = () => [...pontos.children].forEach((b, i) => b.setAttribute('aria-current', i === atual()));
    $('#fabAnt').onclick = () => ir(atual() - 1);
    $('#fabProx').onclick = () => ir(atual() + 1);
    pontos.addEventListener('click', (e) => { const i = [...pontos.children].indexOf(e.target); if (i >= 0) ir(i); });
    trilho.addEventListener('scroll', () => requestAnimationFrame(marcar), { passive: true });
    addEventListener('resize', marcar);
    marcar();
  }
}

/* -------- preços: contas em centavos; a caixa sai com desconto -------- */
const R = window.DUKKY_COMPRA;
const LIMITE = Math.round(R.entregaGratis * 100);
const brl = (c) => 'R$ ' + (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
P.forEach((p) => Object.assign(p, window.DUKKY_PRECO(p.id, painel.precos)));

const FAQ = [
  ['Posso comprar os produtos online?', `Você escolhe os produtos no site, coloca no carrinho e envia o pedido pelo WhatsApp. O pagamento e os detalhes são combinados na conversa.`],
  ['Vocês entregam?', `Sim. Pedidos a partir de ${brl(LIMITE)} têm entrega grátis dentro da cidade de ${R.cidade}. Abaixo desse valor, a retirada é na ${R.retirada}. Para outras cidades, fale com a gente pelo WhatsApp.`],
  ['Qual é o prazo?', `A entrega ou a retirada pode levar ${R.prazo}.`],
  ['Comprar a caixa sai mais barato?', `Sim. Na caixa fechada você ganha ${R.descontoCaixa}% de desconto. A quantidade por caixa aparece em cada produto.`],
  ['Tenho uma distribuidora e quero vender Dukky Gannbas. Como faço?', 'Entre em contato pelo formulário no fim da página e retornaremos em breve com as condições para distribuidores.'],
];

/* -------- monta as seções -------- */
const cats = ['Todos', ...new Set(P.map((p) => p.c))];
/* catálogo: uma fileira por gramatura, da menor para a maior; dentro dela, primeiro os destaques, na ordem definida no painel, e depois os demais em ordem alfabética */
const T = window.DUKKY_TAMANHOS;
const destaques = painel.destaques || [];
const posicao = (p) => { const i = destaques.indexOf(p.id); return i < 0 ? destaques.length : i; };
P.sort((a, b) => posicao(a) - posicao(b) || a.n.localeCompare(b.n, 'pt-BR', { sensitivity: 'base' }));
const tamanhos = [...new Set(P.flatMap((p) => T.lista(p.v)))].sort((a, b) => T.valor(a) - T.valor(b));
$('#chips').innerHTML = cats.map((c, i) => `<button type="button" aria-pressed="${i === 0}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
const cartao = (p, i) => `<button type="button" class="card" data-i="${i}" data-c="${esc(p.c)}"><span class="pic${p.cena ? ' cena' : ''}"><img src="${p.img}" alt="${esc(p.n)}" loading="lazy"></span><b>${esc(p.n)}</b><small>${esc(p.c)} · ${esc(p.v)}</small><span class="preco">${p.un ? brl(p.un) : 'Preço sob consulta'}</span><span class="more">${p.un ? 'Ver e comprar' : 'Ver detalhes'}</span></button>`;
$('#grid').innerHTML = tamanhos.map((t) => `<section class="tam" aria-label="Produtos de ${esc(t)}"><div class="tamcab"><h3>${esc(t)}</h3><span class="count"></span><div class="arrows"><button type="button" class="arrow" data-d="-1" aria-label="Ver produtos anteriores de ${esc(t)}">&#8592;</button><span class="page"></span><button type="button" class="arrow" data-d="1" aria-label="Ver mais produtos de ${esc(t)}">&#8594;</button></div></div><div class="faixa">${P.map((p, i) => (T.lista(p.v).includes(t) ? cartao(p, i) : '')).join('')}</div></section>`).join('');
/* comprar: unidade ou caixa, quantidade e botão; usado na lista de compra e nos detalhes do produto */
const compra = (p, onde) => (p.un ? `<div class="compra" data-id="${esc(p.id)}"><fieldset><legend class="so-leitor">Comprar por unidade ou caixa</legend><label><input type="radio" name="${onde}-${esc(p.id)}" value="un" checked><span>Unidade</span><b>${brl(p.un)}</b></label>${p.cx ? `<label><input type="radio" name="${onde}-${esc(p.id)}" value="cx"><span>Caixa com ${p.cx}<em>${R.descontoCaixa}% desconto</em></span><b>${brl(p.caixa)}</b></label>` : ''}</fieldset><div class="acao"><div class="qtd"><button type="button" data-q="-1" aria-label="Diminuir quantidade">−</button><output aria-label="Quantidade">1</output><button type="button" data-q="1" aria-label="Aumentar quantidade">+</button></div><button type="button" class="btn solid por">Adicionar</button></div></div>`
  : `<div class="consulta"><p>Preço sob consulta</p><a class="btn ghost" target="_blank" rel="noopener" href="${waLink('Olá! Vim pelo site e quero saber o preço do ' + p.n + ' (' + p.v + ').')}">Perguntar o preço</a></div>`);
const loja = [...P.filter((p) => p.un), ...P.filter((p) => !p.un)];
$('#lojaGrid').innerHTML = loja.map((p) => `<article class="item" data-c="${esc(p.c)}"><div class="pic${p.cena ? ' cena' : ''}"><img src="${p.img}" alt="" loading="lazy"></div><div class="dados"><h3>${esc(p.n)}</h3><p class="vol">${esc(p.v)}</p>${compra(p, 'loja')}</div></article>`).join('');
/* kits: aparecem só se todos os produtos estiverem no site e com preço */
const KITS = window.DUKKY_KITS.map((k) => ({ ...k, id: k.f, kit: k.itens.length, img: I + k.f + '.webp' + V, prods: k.itens.map((id) => P.find((p) => p.id === id)), un: window.DUKKY_PRECO_KIT(k, painel.precos) }))
  .filter((k) => k.un && k.prods.every(Boolean));
$('#kits').hidden = !KITS.length;
$('#kitGrid').innerHTML = KITS.map((k) => `<article class="kit"><img src="${k.img}" alt="${esc(k.prods.map((p) => p.n).join(', '))}" loading="lazy" width="864" height="1152"><div><p class="kicker">Kit</p><h2>${esc(k.n)}</h2><p class="lead">${esc(k.v)}:</p><ul>${k.prods.map((p) => `<li>${esc(p.n)}</li>`).join('')}</ul><p class="kpreco">${brl(k.un)}</p><div class="compra" data-id="${esc(k.id)}"><div class="acao"><div class="qtd"><button type="button" data-q="-1" aria-label="Diminuir quantidade">−</button><output aria-label="Quantidade">1</output><button type="button" data-q="1" aria-label="Aumentar quantidade">+</button></div><button type="button" class="btn solid por">Adicionar</button></div></div></div></article>`).join('');
/* foto enviada pelo painel com fundo: preenche o quadro */
const temFundo = (im) => {
  const c = document.createElement('canvas'); c.width = c.height = 24;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0, 24, 24);
  return x.getImageData(0, 0, 24, 24).data.every((v, i) => i % 4 < 3 || v > 250);
};
$$('.pic:not(.cena) img').forEach((im) => {
  const ver = () => {
    if (temFundo(im)) im.parentNode.classList.add('cena');
  };
  if (im.complete && im.naturalWidth) ver(); else im.addEventListener('load', ver, { once: true });
});
const MQ = ['Desde 2018', 'Santana do Paraíso (MG)', 'Perfume que dura', 'Fabricação própria', 'Ótimo rendimento', 'Qualidade de fábrica', 'Preço justo', 'Atendimento a revendas'];
const mqh = MQ.map((w) => `<span>${esc(w)}</span>`).join('');
$('#mq').innerHTML = mqh + mqh;
$('#faq').innerHTML = FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
$$('.js-wa').forEach((a) => { a.href = waLink(); a.target = '_blank'; a.rel = 'noopener'; });

/* fileiras do catálogo: cada gramatura rola para os lados com as suas setas */
const plural = (n) => n + (n === 1 ? ' produto' : ' produtos');
const fileiras = $$('.tam').map((sec) => {
  const faixa = sec.querySelector('.faixa'), [ant, prox] = sec.querySelectorAll('.arrow');
  const visiveis = () => [...faixa.querySelectorAll('.card:not([hidden])')];
  const passo = () => faixa.clientWidth + parseFloat(getComputedStyle(faixa).columnGap || 0);
  const nav = () => {
    const vis = visiveis();
    if (!vis.length) return;
    const cols = +getComputedStyle(faixa).getPropertyValue('--cols') || 4;
    const total = Math.ceil(vis.length / cols), max = faixa.scrollWidth - faixa.clientWidth - 2;
    const fim = faixa.scrollLeft >= max;
    sec.querySelector('.arrows').hidden = total < 2;
    sec.querySelector('.page').textContent = (fim ? total : Math.min(total, Math.round(faixa.scrollLeft / passo()) + 1)) + ' de ' + total;
    ant.disabled = faixa.scrollLeft <= 2; prox.disabled = fim;
  };
  sec.querySelector('.arrows').addEventListener('click', (e) => { const b = e.target.closest('.arrow'); if (b) faixa.scrollBy({ left: b.dataset.d * passo(), behavior: reduce ? 'auto' : 'smooth' }); });
  faixa.addEventListener('scroll', () => requestAnimationFrame(nav), { passive: true });
  addEventListener('resize', nav);
  return () => { const n = visiveis().length; sec.hidden = !n; sec.querySelector('.count').textContent = plural(n); faixa.scrollLeft = 0; nav(); };
});

/* filtro por categoria */
const filtrar = (c) => {
  $$('.card').forEach((k) => { k.hidden = c !== 'Todos' && k.dataset.c !== c; });
  $('#count').textContent = plural(P.filter((p) => c === 'Todos' || p.c === c).length);
  fileiras.forEach((f) => f());
};
$('#chips').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  $$('#chips button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  filtrar(b.dataset.c);
});
filtrar('Todos');

/* detalhes do produto */
const modal = $('#modal');
let lastFocus = null;
$('#grid').addEventListener('click', (e) => {
  const c = e.target.closest('.card'); if (!c) return;
  const p = P[+c.dataset.i];
  $('#mImg').src = p.img; $('#mImg').alt = p.n;
  const todas = extras[p.id] ? [p.img, ...extras[p.id].map(enviada)] : [];
  $('#mMais').hidden = !todas.length;
  $('#mMais').innerHTML = todas.map((u, i) => `<button type="button" aria-label="Ver foto ${i + 1}" aria-pressed="${!i}"><img src="${u}" alt=""></button>`).join('');
  $('#mCat').textContent = p.c; $('#mName').textContent = p.n; $('#mDesc').textContent = p.d; $('#mVol').textContent = 'Conteúdo: ' + p.v;
  $('#mCompra').innerHTML = p.un ? compra(p, 'det') : '<p class="preco">Preço sob consulta</p>';
  $('#mWa').textContent = p.un ? 'Tirar dúvida no WhatsApp' : 'Perguntar o preço no WhatsApp'; $('#mWa').className = 'btn ' + (p.un ? 'ghost' : 'wa');
  $('#mWa').href = waLink((p.un ? 'Olá! Tenho uma dúvida sobre o ' : 'Olá! Vim pelo site e quero saber o preço do ') + p.n + ' (' + p.v + ').'); $('#mWa').target = '_blank'; $('#mWa').rel = 'noopener';
  lastFocus = c; modal.hidden = false; document.body.style.overflow = 'hidden'; $('#mClose').focus();
});
$('#mMais').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  $('#mImg').src = b.firstChild.src;
  $$('#mMais button').forEach((x) => x.setAttribute('aria-pressed', x === b));
});
const closeM = () => { modal.hidden = true; document.body.style.overflow = ''; lastFocus?.focus(); };
$('#mClose').onclick = closeM;
modal.addEventListener('click', (e) => { if (e.target === modal) closeM(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden && !carrinho.open) closeM(); });

/* -------- lista de compra: filtro por categoria, com os primeiros à vista e o resto a um toque -------- */
let lojaCat = 'Todos', lojaTudo = false;
const PRIMEIROS = 8;
$('#lojaChips').innerHTML = cats.map((c, i) => `<button type="button" aria-pressed="${i === 0}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
const verLoja = () => {
  const vis = $$('.item').filter((k) => { const ok = lojaCat === 'Todos' || k.dataset.c === lojaCat; k.hidden = true; return ok; });
  vis.forEach((k, i) => { k.hidden = !lojaTudo && i >= PRIMEIROS; });
  $('#lojaMais').hidden = lojaTudo || vis.length <= PRIMEIROS;
  $('#lojaMais').textContent = `Mostrar todos os ${vis.length} produtos`;
};
$('#lojaChips').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  $$('#lojaChips button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  lojaCat = b.dataset.c; lojaTudo = false; verLoja();
});
$('#lojaMais').onclick = () => { lojaTudo = true; verLoja(); $$('.item:not([hidden])')[PRIMEIROS]?.querySelector('button, a')?.focus({ preventScroll: true }); };
verLoja();

/* -------- carrinho: fica guardado no aparelho da pessoa; o pedido segue pelo WhatsApp -------- */
const carrinho = $('#carrinho'), GUARDA = 'dukky-carrinho', MAX = 999;
const prod = (id) => [...P, ...KITS].find((p) => p.id === id && p.un);
let itens = [], recebe = 'entrega';
try {
  itens = JSON.parse(localStorage.getItem(GUARDA) || '[]')
    .filter((x) => x && prod(x.id) && (x.t === 'un' || (x.t === 'cx' && prod(x.id).cx)) && Number.isInteger(x.q) && x.q > 0)
    .map((x) => ({ id: x.id, t: x.t, q: Math.min(MAX, x.q) }));
} catch { itens = []; }
const valor = (x) => (x.t === 'cx' ? prod(x.id).caixa : prod(x.id).un) * x.q;
const total = () => itens.reduce((s, x) => s + valor(x), 0);
const tipo = (x) => (x.t === 'cx' ? `Caixa com ${prod(x.id).cx}` : prod(x.id).kit ? 'Kit' : 'Unidade');
/* número do pedido: vai na mensagem e no relatório do painel. Vale até esvaziar o carrinho ou passar 12 horas do envio */
let numero = null;
try { numero = JSON.parse(localStorage.getItem('dukky-pedido')); } catch { /* começa outro */ }
const guardarNumero = () => { try { localStorage.setItem('dukky-pedido', JSON.stringify(numero)); } catch { /* só nesta visita */ } };
const codigo = () => {
  if (!/^[A-HJ-NP-Z2-9]{6}$/.test(numero?.c) || (numero.t && Date.now() - numero.t > 432e5)) {
    numero = { c: [...crypto.getRandomValues(new Uint8Array(6))].map((b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join(''), t: 0 };
    guardarNumero();
  }
  return numero.c;
};
const mensagem = () => {
  const t = total(), nome = $('#cNome').value.trim();
  const linhas = itens.map((x, i) => {
    const p = prod(x.id), q = x.t === 'cx' ? `${x.q} ${x.q === 1 ? 'caixa' : 'caixas'} com ${p.cx}` : `${x.q} ${p.kit ? (x.q === 1 ? 'kit' : 'kits') : x.q === 1 ? 'unidade' : 'unidades'}`;
    return `${i + 1}. ${p.n} (${p.kit ? p.prods.map((k) => k.n.replace('Aromatizante ', '')).join(', ') + '; ' : ''}${p.v})\n   ${q}: ${brl(valor(x))}`;
  });
  const como = t < LIMITE || recebe === 'retirada' ? `Retirada na ${R.retirada}` : recebe === 'entrega' ? `Entrega grátis em ${R.cidade}` : `Entrega fora de ${R.cidade} (a combinar)`;
  return `Olá! Quero fazer este pedido pelo site da Dukky Gannbas:\n\nPedido nº ${codigo()}\n\n${linhas.join('\n')}\n\n*Total: ${brl(t)}*\nRecebimento: ${como}\nPrazo: ${R.prazo}${nome ? '\nNome: ' + nome : ''}`;
};
const atualizarLink = () => { $('#cEnviar').href = waLink(mensagem()); };
const mostrarCarrinho = () => {
  try { localStorage.setItem(GUARDA, JSON.stringify(itens)); } catch { /* sem armazenamento: vale só nesta visita */ }
  const n = itens.reduce((s, x) => s + x.q, 0), t = total(), gratis = t >= LIMITE;
  $('#navQtd').textContent = n; $('#navQtd').hidden = !n;
  $('#abrirCarrinho').setAttribute('aria-label', `Abrir carrinho, ${n} ${n === 1 ? 'item' : 'itens'}`);
  $('#barra').hidden = !n; $('#barraTotal').textContent = brl(t);
  $('#cVazio').hidden = !!n; $('#cCheio').hidden = !n;
  if (!n) return;
  $('#cItens').innerHTML = itens.map((x, i) => {
    const p = prod(x.id);
    return `<li data-i="${i}"><img src="${p.img}" alt=""><div><b>${esc(p.n)}</b><small>${esc(p.v)} · ${tipo(x)}</small><div class="acao"><div class="qtd"><button type="button" data-q="-1" aria-label="Diminuir quantidade de ${esc(p.n)}">−</button><output aria-label="Quantidade">${x.q}</output><button type="button" data-q="1" aria-label="Aumentar quantidade de ${esc(p.n)}">+</button></div><strong>${brl(valor(x))}</strong></div><button type="button" class="tirar" aria-label="Remover ${esc(p.n)}">Remover</button></div></li>`;
  }).join('');
  $('#cTotal').textContent = brl(t);
  $('#cFalta').textContent = gratis ? `Você ganhou entrega grátis em ${R.cidade}.` : `Faltam ${brl(LIMITE - t)} para ganhar entrega grátis em ${R.cidade}.`;
  $('#cFalta').classList.toggle('ok', gratis);
  $('#cRetira').hidden = gratis; $('#cRecebe').hidden = !gratis;
  atualizarLink();
};
const adicionar = (id, t, q) => {
  const x = itens.find((k) => k.id === id && k.t === t);
  if (x) x.q = Math.min(MAX, x.q + q); else itens.push({ id, t, q });
  mostrarCarrinho();
};
document.addEventListener('click', (e) => {
  const cx = e.target.closest('.compra'); if (!cx) return;
  const out = cx.querySelector('output'), b = e.target.closest('button'); if (!b) return;
  if (b.dataset.q) { out.textContent = clamp(+out.textContent + +b.dataset.q, 1, MAX); return; }
  adicionar(cx.dataset.id, cx.querySelector('input:checked')?.value || 'un', +out.textContent);
  out.textContent = 1;
  b.textContent = 'Adicionado'; b.classList.add('feito');
  clearTimeout(b.volta); b.volta = setTimeout(() => { b.textContent = 'Adicionar'; b.classList.remove('feito'); }, 1800);
  $('#cAviso').textContent = `${prod(cx.dataset.id).n} adicionado ao carrinho. Total: ${brl(total())}.`;
});
$('#cItens').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const i = +b.closest('li').dataset.i, q = b.dataset.q;
  if (q) itens[i].q = Math.min(MAX, itens[i].q + +q);
  if (!q || itens[i].q < 1) itens.splice(i, 1);
  mostrarCarrinho();
  /* a lista foi refeita: devolve o foco ao mesmo botão */
  ($('#cItens').children[i]?.querySelector(q ? `[data-q="${q}"]` : '.tirar') || $('#cFechar')).focus();
});
const abrirCarrinho = () => { if (!modal.hidden) closeM(); carrinho.showModal(); document.body.style.overflow = 'hidden'; };
$('#abrirCarrinho').onclick = $('#barra').onclick = abrirCarrinho;
$('#cFechar').onclick = () => carrinho.close();
$('#cVoltar').onclick = $('#cMais').onclick = () => { carrinho.close(); $('#comprar').scrollIntoView(); };
carrinho.addEventListener('close', () => { document.body.style.overflow = ''; });
carrinho.addEventListener('click', (e) => { if (e.target === carrinho) carrinho.close(); });
$('#cLimpar').onclick = () => { itens = []; numero = null; guardarNumero(); mostrarCarrinho(); $('#cFechar').focus(); };
$('#cRecebe').addEventListener('change', (e) => { recebe = e.target.value; atualizarLink(); });
$('#cNome').addEventListener('input', atualizarLink);
/* registra o pedido no painel sem atrasar a abertura do WhatsApp; se falhar, o pedido segue do mesmo jeito */
$('#cEnviar').addEventListener('click', () => {
  atualizarLink();
  const corpo = JSON.stringify({ c: codigo(), itens, recebe, nome: $('#cNome').value.trim() });
  numero.t = Date.now(); guardarNumero();
  fetch('painel/pedido.php', { method: 'POST', body: corpo, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
});
mostrarCarrinho();

/* menu do celular */
const menuBtn = $('#menuBtn');
menuBtn.onclick = () => { const o = document.body.classList.toggle('menu-open'); menuBtn.setAttribute('aria-expanded', o); menuBtn.querySelector('span').textContent = o ? 'Fechar' : 'Menu'; };
$('#menu').addEventListener('click', () => { document.body.classList.remove('menu-open'); menuBtn.setAttribute('aria-expanded', false); menuBtn.querySelector('span').textContent = 'Menu'; });

/* formulário: abre o WhatsApp com a mensagem pronta */
$('#form').addEventListener('submit', (e) => {
  e.preventDefault();
  const t = `Olá! Sou ${$('#fNome').value}${$('#fCidade').value ? ', de ' + $('#fCidade').value : ''}. Perfil: ${$('#fTipo').value}. ${$('#fMsg').value}`.trim();
  const url = waLink(t);
  $('#formWa').href = url; $('#formOut').hidden = false;
  window.open(url, '_blank', 'noopener');
});

/* -------- início: linha completa parada sobre a água (só a água se move) -------- */
const hc = $('#water');
const MOB = () => innerWidth / innerHeight < .8;
const startMob = MOB();
const local = startMob ? 'inicio-celular' : 'inicio';
const src = fotos[local] ? enviada(fotos[local]) : I + (startMob ? 'grupo-m' : 'grupo') + '.webp' + V;
$('#heroFallback').src = src;
const img = new Image();
img.onload = () => {
  let W = null;
  try { W = WaterScene(hc, [img]); } catch (e) { console.error(e); }
  if (!W) { document.documentElement.classList.add('no-gl'); return; }
  const ga = img.naturalWidth / img.naturalHeight;
  let visible = true;
  new IntersectionObserver((es) => es.forEach((e) => (visible = e.isIntersecting))).observe(hc);
  const layout = () => {
    const vh = hc.clientHeight, asp = hc.clientWidth / vh, mob = asp < .8;
    const st = W.st; st.idx = 0; st.rise = 1; st.vis = 1; st.bx = 0;
    if (mob) { st.yb = -.47; st.yh = -.16; st.h = Math.min(.62, asp * .94 / ga); }
    else { st.yb = -.445; st.yh = -.17; st.h = Math.min(.40, asp * .9 / ga); }
    const cb = $('#heroCopy .ctas').getBoundingClientRect().bottom - hc.getBoundingClientRect().top;
    st.h = Math.max(.16, Math.min(st.h, (.5 - (cb + 24) / vh) - st.yb));
  };
  layout(); addEventListener('resize', layout);
  /* ondas onde o mouse ou o dedo passa */
  let lastImp = 0;
  const hero = $('#topo');
  hero.addEventListener('pointermove', (e) => {
    const t = performance.now(); if (t - lastImp < 90) return; lastImp = t;
    const [x, y] = W.toScene(e.clientX, e.clientY); if (y < W.st.yh - .01) W.impact(x, y, e.pointerType === 'touch' ? .006 : .0035);
  });
  hero.addEventListener('pointerdown', (e) => { const [x, y] = W.toScene(e.clientX, e.clientY); if (y < W.st.yh - .01) W.impact(x, y, .012); });
  /* gotas aleatórias */
  const drop = () => {
    if (visible && !reduce) { const asp = hc.clientWidth / hc.clientHeight; W.impact((Math.random() - .5) * asp, W.st.yh - .03 - Math.random() * .4, .004 + Math.random() * .004); }
    setTimeout(drop, 1600 + Math.random() * 2600);
  };
  setTimeout(drop, 1200);
  const frame = () => { if (visible) W.draw(); if (!reduce) requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
};
img.onerror = () => document.documentElement.classList.add('no-gl');
img.src = src;
})();
