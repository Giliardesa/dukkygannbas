{
const WA = '5531971799915';
const waLink = (t) => 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t || 'Olá! Vim pelo site da Dukky Gannbas e gostaria de uma cotação.');
const I = 'assets/img/';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* -------- produtos (informações tiradas dos rótulos) -------- */
const P = [
  { f: 'alpha-x', n: 'Limpa Vidros Alpha X', c: 'Vidros', v: '1 litro', d: 'Com álcool. Remove manchas, dá brilho e protege contra poeiras. Secagem rápida.' },
  { f: 'woohoo', n: 'Multiuso WooHoo! Multi.Oxy', c: 'Multiuso', v: '1 litro', d: 'Multiuso desengordurante à base de peróxido de hidrogênio. Limpa, lustra e remove sujeiras difíceis.' },
  { f: 'trix', n: 'Multiuso Limpa Tudo Trix', c: 'Multiuso', v: '1 litro', d: 'Multiuso com ação desengordurante.' },
  { f: 'lama-negra', n: 'Detergente Gel Lama Negra', c: 'Cozinha', v: '1 litro', d: 'Detergente em gel.' },
  { f: 'neutro-1l', n: 'Detergente Lava Louças Neutro+', c: 'Cozinha', v: '1 litro (litrão)', d: 'Detergente lava-louças neutro. Rende 2 vezes mais.' },
  { f: 'neutro-2l', n: 'Detergente Lava Louças Neutro+', c: 'Cozinha', v: '2 litros', d: 'Detergente lava-louças neutro. Rende 2 vezes mais.' },
  { f: 'neutro-5l', n: 'Detergente Neutro Concentrado', c: 'Cozinha', v: '5 litros', d: 'Detergente lava-louças neutro concentrado, em galão.' },
  { f: 'pinho-plus', n: 'Sabão Pastoso Pinho Plus', c: 'Cozinha', v: '2 litros', d: 'Sabão pastoso Otmus Gel concentrado.' },
  { f: 'pinho-plus-1l', n: 'Sabão Pastoso Pinho Plus', c: 'Cozinha', v: '1 litro', d: 'Sabão pastoso Otmus Gel concentrado.' },
  { f: 'amaciante', n: 'Amaciante Bey Bey', c: 'Roupas', v: '2 litros', d: 'Perfume e maciez para as roupas da família.' },
  { f: 'tomket', n: 'Shampoo Lava-Roupas Tomket', c: 'Roupas', v: '2 litros', d: 'Shampoo lava-roupas.' },
  { f: 'al-fayed', n: 'Lava Roupas Al Fayed Limpeza Profunda', c: 'Roupas', v: '2 litros', d: 'Lava-roupas líquido de limpeza profunda, que não deixa resíduos.' },
  { f: 'sabao-po', n: 'Sabão em Pó Al Fayed', c: 'Roupas', v: '2 kg', d: 'Sabão em pó lava-roupas.' },
  { f: 'lavanda-blue', n: 'Limpador Perfumado Lavanda Blue', c: 'Pisos e ambientes', v: '5 litros', d: 'Limpador perfumado para pisos e ambientes.' },
  { f: 'flor-do-nilo', n: 'Limpador Perfumado Flor do Nilo', c: 'Pisos e ambientes', v: '5 litros', d: 'Limpador perfumado para pisos e ambientes.' },
  { f: 'rosas', n: 'Limpador Perfumado Rosas', c: 'Pisos e ambientes', v: '5 litros', d: 'Limpador perfumado para pisos e ambientes.' },
  { f: 'eucalipto', n: 'Limpador Perfumado Eucalipto', c: 'Pisos e ambientes', v: '1 litro', d: 'Limpador perfumado de uso geral. Desinfeta ambientes.' },
  { f: 'pinho-brix', n: 'Pinho Brix', c: 'Pisos e ambientes', v: '1 litro', d: 'Limpador perfumado com base de óleo de pinho. Desinfeta ambientes.' },
  { f: 'eucalipto-gel', n: 'Eucalipto Gel Dukmax', c: 'Pisos e ambientes', v: '2 litros', d: 'Limpador em gel de uso geral, com perfume de eucalipto.' },
  { f: 'pinho-gel', n: 'Pinho Gel Dukmax', c: 'Pisos e ambientes', v: '2 litros', d: 'Limpador em gel de uso geral, com perfume de pinho.' },
  { f: 'agua-sanitaria', n: 'Água Sanitária Vilarejo', c: 'Limpeza pesada', v: '5 litros', d: 'Água sanitária com cloro ativo. Rende mais.' },
  { f: 'extrai-2l', n: 'Cloro Gel Extrai', c: 'Limpeza pesada', v: '2 litros', d: 'Detergente clorado em gel.' },
  { f: 'extrai-5l', n: 'Cloro Gel Extrai', c: 'Limpeza pesada', v: '5 litros', d: 'Detergente clorado em gel, em galão.' },
  { f: 'limpa-pedras-2l', n: 'Limpa Pedras', c: 'Limpeza pesada', v: '2 litros', d: 'Limpeza pesada de pedras rústicas e porosas. Concentrado para diluição.' },
  { f: 'limpa-pedras-5l', n: 'Limpa Pedras', c: 'Limpeza pesada', v: '5 litros', d: 'Limpeza pesada de pedras rústicas e porosas. Concentrado para diluição, em galão.' },
  { f: 'priori-cristal', n: 'Álcool Gel Priori Cristal', c: 'Higiene', v: '500 ml', d: 'Álcool gel que limpa e desinfeta. Uso geral.' },
  { f: 'priori-neutro', n: 'Álcool Gel Priori Neutro', c: 'Higiene', v: '2 litros', d: 'Álcool gel que limpa e desinfeta. Uso geral.' },
  { f: 'angelus', n: 'Aromatizante Angelus', c: 'Aromatizantes', v: '500 ml', d: 'Aromatizante de ambientes com fragrância única.' },
  { f: 'iconico', n: 'Aromatizante Icônico Pétalas de Rosas', c: 'Aromatizantes', v: '500 ml', d: 'Aromatizante de ambientes com perfume de pétalas de rosas.' },
  { f: 'flor-borboletas', n: 'Aromatizante Flor de Borboletas', c: 'Aromatizantes', v: '500 ml', d: 'Aromatizante de ambientes.' },
  { f: 'ayda-holl', n: 'Desodorizante Ayda Holl', c: 'Aromatizantes', v: '1 litro', d: 'Desodorizante Show das Flores, que perfuma o seu ambiente.' },
  { f: 'magnatta', n: 'Essência de Eucalipto Magnatta Saunas', c: 'Aromatizantes', v: '500 ml e 1 litro', d: 'Essência de eucalipto pronta para uso, para saunas secas e a vapor.' },
  { f: 'autochamps', n: 'Shampoo Automotivo Autochamps Ultra', c: 'Automotivo', v: '1 litro', d: 'Shampoo automotivo para lavar o seu carro.' },
];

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
$('#chips').innerHTML = cats.map((c, i) => `<button type="button" aria-pressed="${i === 0}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
$('#grid').innerHTML = P.map((p, i) => `<button type="button" class="card" data-i="${i}" data-c="${esc(p.c)}"><span class="pic"><img src="${I + p.f}.webp" alt="${esc(p.n)}" loading="lazy"></span><b>${esc(p.n)}</b><small>${esc(p.c)} · ${esc(p.v)}</small><span class="more">Ver detalhes</span></button>`).join('');
$('#kitGrid').innerHTML = KITS.map((k) => `<article class="kit"><div class="grp">${k.imgs.map((f, j) => `<img src="${I + f}.webp" alt="" loading="lazy" style="--h:${j === 1 ? 100 : 84}%">`).join('')}</div><h3>${esc(k.n)}</h3><p>${esc(k.p)} Montamos a composição com você.</p><a class="btn wa" href="${waLink('Olá! Quero saber mais sobre o ' + k.n + ' da Dukky Gannbas.')}">Montar meu kit</a></article>`).join('');
const MQ = ['Desde 2018', 'Santana do Paraíso (MG)', 'Perfume que dura', 'Fabricação própria', 'Ótimo rendimento', 'Qualidade de fábrica', 'Preço justo', 'Atendimento a revendas'];
const mqh = MQ.map((w) => `<span>${esc(w)}</span>`).join('');
$('#mq').innerHTML = mqh + mqh;
$('#faq').innerHTML = FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
$$('.js-wa').forEach((a) => { a.href = waLink(); a.target = '_blank'; a.rel = 'noopener'; });

/* filtro por categoria */
const count = () => { const n = $$('.card:not([hidden])').length; $('#count').textContent = n + (n === 1 ? ' produto' : ' produtos'); };
$('#chips').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  $$('#chips button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  const c = b.dataset.c;
  $$('.card').forEach((k) => { k.hidden = c !== 'Todos' && k.dataset.c !== c; });
  count();
});
count();

/* detalhes do produto */
const modal = $('#modal');
let lastFocus = null;
$('#grid').addEventListener('click', (e) => {
  const c = e.target.closest('.card'); if (!c) return;
  const p = P[+c.dataset.i];
  $('#mImg').src = I + p.f + '.webp'; $('#mImg').alt = p.n;
  $('#mCat').textContent = p.c; $('#mName').textContent = p.n; $('#mDesc').textContent = p.d; $('#mVol').textContent = 'Conteúdo: ' + p.v;
  $('#mWa').href = waLink('Olá! Quero uma cotação do ' + p.n + ' (' + p.v + ').'); $('#mWa').target = '_blank'; $('#mWa').rel = 'noopener';
  lastFocus = c; modal.hidden = false; document.body.style.overflow = 'hidden'; $('#mClose').focus();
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
const src = startMob ? 'grupo-m' : 'grupo';
$('#heroFallback').src = I + src + '.webp';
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
img.src = I + src + '.webp';
}
