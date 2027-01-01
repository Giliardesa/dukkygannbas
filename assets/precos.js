/* -------- preços e quantidade por caixa: tabela de preços Dukky Gannbas 2027 --------
   'id do produto': [preço da unidade em reais, unidades por caixa]
   O preço salvo no painel vale no lugar do que está aqui.
   Produto que não está aqui aparece como "Preço sob consulta". Sem preço na tabela: Eucalipto 1 litro,
   Lavanda Blue 5 litros, Limpa Pedras 2 litros, Sabão em Pó, Priori Cristal, Floral e Púrpura.
   Al Fayed 2 litros está como R$ 79,90 na tabela e aguarda confirmação: 'al-fayed': [79.9, 8] */
window.DUKKY_PRECOS = {
  'angelus': [25.9, 12],
  'flor-borboletas': [25.9, 12],
  'iconico': [25.9, 12],
  'magnatta-500': [64.9, 12],
  'magnatta': [111.9, 10],
  'neutro-1l': [10.9, 12],
  'ayda-holl': [8.9, 12],
  'pinho-brix': [8.9, 12],
  'alpha-x': [15.9, 12],
  'woohoo': [10.9, 12],
  'trix': [11.9, 12],
  'autochamps': [15.9, 12],
  'lama-negra': [11.9, 12],
  'pinho-plus-1l': [17.9, 12],
  'amaciante': [9.9, 8],
  'extrai-2l': [14.9, 8],
  'neutro-2l': [11.9, 8],
  'alva-2l': [8.9, 8],
  'flor-do-nilo-2l': [8.9, 8],
  'rosas-2l': [8.9, 8],
  'novo-39d7cfd737e6': [8.9, 8], /* Lavanda Blue 2 litros, cadastrado pelo painel */
  'eucalipto-2l': [11.9, 8],
  'pinho-plus': [31.9, 8],
  'pinho-gel': [15.9, 8],
  'eucalipto-gel': [17.9, 8],
  'tomket': [21.9, 8],
  'agua-sanitaria': [15.9, 4],
  'extrai-5l': [25.9, 4],
  'neutro-5l': [25.9, 4],
  'limpa-pedras-5l': [49.9, 4],
  'alva-5l': [16.9, 4],
  'flor-do-nilo': [16.9, 4],
  'rosas': [16.9, 4],
};
/* regras da compra */
window.DUKKY_COMPRA = {
  descontoCaixa: 5, /* % */
  entregaGratis: 199, /* reais; a partir deste valor */
  cidade: 'Ipatinga',
  retirada: 'Rua Johann Mendel, 340',
  prazo: 'até 5 dias, de acordo com o estoque',
};
/* preço em vigor de um produto, em centavos: o do painel ou, sem ele, o da tabela acima. un = 0: sob consulta; cx = 0: só por unidade */
window.DUKKY_PRECO = (id, doPainel) => {
  const t = window.DUKKY_PRECOS[id];
  const { un, cx } = (doPainel || {})[id] || (t ? { un: Math.round(t[0] * 100), cx: t[1] } : { un: 0, cx: 0 });
  return { un, cx, caixa: Math.round(un * cx * (100 - window.DUKKY_COMPRA.descontoCaixa) / 100) };
};
/* -------- kits: soma do preço da unidade de cada produto, com desconto (%). Um kit por linha: o painel também lê daqui --------
   Se algum produto do kit estiver oculto, excluído ou sem preço, o kit sai do site. Foto em assets/img/<f>.webp */
window.DUKKY_KITS = [
  { f: 'kit-aromatizantes', n: 'Kit Aromatizantes', v: '3 frascos de 500 ml', desconto: 5, itens: ['flor-borboletas', 'angelus', 'iconico'] },
];
window.DUKKY_PRECO_KIT = (k, doPainel) => {
  const l = k.itens.map((id) => window.DUKKY_PRECO(id, doPainel).un);
  return l.every(Boolean) ? Math.round(l.reduce((s, v) => s + v, 0) * (100 - k.desconto) / 100) : 0;
};
