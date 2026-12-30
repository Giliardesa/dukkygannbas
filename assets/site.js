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
const V = '?v=7';
/* catálogo: foto com fundo; kits e início: produto recortado, sem fundo */
const foto = (f) => (fotos['produto:' + f] ? enviada(fotos['produto:' + f]) : I + 'cat/' + f + '.webp' + V);
const recorte = (f) => (fotos['produto:' + f] ? enviada(fotos['produto:' + f]) : I + f + '.webp' + V);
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

const KITS = [
  { n: 'Kit Residencial', p: 'O básico da casa: louça, roupas e vidros.', imgs: ['amaciante', 'woohoo', 'alpha-x'] },
  { n: 'Kit Comercial', p: 'Para lojas, escritórios e restaurantes que limpam todo dia.', imgs: ['angelus', 'neutro-5l', 'priori-cristal'] },
  { n: 'Kit Sítio', p: 'Varandas, pisos e áreas externas pedem limpeza pesada.', imgs: ['pinho-brix', 'agua-sanitaria', 'extrai-2l'] },
];

const FAQ = [
  ['Posso comprar os produtos online?', 'Não. É possível fazer uma pré-encomenda. A venda final depende da disponibilidade em estoque e da logística de entrega no caso de cliente final.'],
  ['Como faço para comprar os produtos?', 'Fale com a gente pelo WhatsApp, pelo e-mail de vendas ou pelo formulário abaixo. Teremos prazer em ajudar.'],
  ['Tenho uma distribuidora e quero vender Dukky Gannbas. Como faço?', 'Entre em contato pelo formulário no fim da página e retornaremos em breve com as condições para distribuidores.'],
  ['Qual o tempo de entrega para o meu negócio?', 'As entregas dependem da disponibilidade de estoque. Para uma previsão exata, faça uma cotação com a nossa equipe.'],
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
const cartao = (p, i) => `<button type="button" class="card" data-i="${i}" data-c="${esc(p.c)}"><span class="pic${p.cena ? ' cena' : ''}"><img src="${p.img}" alt="${esc(p.n)}" loading="lazy"></span><b>${esc(p.n)}</b><small>${esc(p.c)} · ${esc(p.v)}</small><span class="more">Ver detalhes</span></button>`;
$('#grid').innerHTML = tamanhos.map((t) => `<section class="tam" aria-label="Produtos de ${esc(t)}"><div class="tamcab"><h3>${esc(t)}</h3><span class="count"></span><div class="arrows"><button type="button" class="arrow" data-d="-1" aria-label="Ver produtos anteriores de ${esc(t)}">&#8592;</button><span class="page"></span><button type="button" class="arrow" data-d="1" aria-label="Ver mais produtos de ${esc(t)}">&#8594;</button></div></div><div class="faixa">${P.map((p, i) => (T.lista(p.v).includes(t) ? cartao(p, i) : '')).join('')}</div></section>`).join('');
$('#kitGrid').innerHTML = KITS.map((k) => `<article class="kit"><div class="grp">${k.imgs.filter((f) => !fora.has(f)).map((f, j) => `<img src="${recorte(f)}"${fotos['produto:' + f] ? ` data-f="${f}"` : ''} alt="" loading="lazy" style="--h:${j === 1 ? 100 : 84}%">`).join('')}</div><h3>${esc(k.n)}</h3><p>${esc(k.p)} Montamos a composição com você.</p><a class="btn wa" href="${waLink('Olá! Quero saber mais sobre o ' + k.n + ' da Dukky Gannbas.')}">Montar meu kit</a></article>`).join('');
/* foto enviada pelo painel com fundo: preenche o quadro no catálogo, e nos kits vale o recorte do site */
const temFundo = (im) => {
  const c = document.createElement('canvas'); c.width = c.height = 24;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0, 24, 24);
  return x.getImageData(0, 0, 24, 24).data.every((v, i) => i % 4 < 3 || v > 250);
};
$$('.card .pic:not(.cena) img, .kit .grp img[data-f]').forEach((im) => {
  const ver = () => {
    if (!temFundo(im)) return;
    if (im.dataset.f) im.src = I + im.dataset.f + '.webp' + V; else im.parentNode.classList.add('cena');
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
  $('#mWa').href = waLink('Olá! Quero uma cotação do ' + p.n + ' (' + p.v + ').'); $('#mWa').target = '_blank'; $('#mWa').rel = 'noopener';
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
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeM(); });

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
