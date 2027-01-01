/* Aba Relatórios: lista os pedidos e baixa produtos e pedidos em Excel. */
window.DUKKY_RELATORIOS = ({ $, el, botao, enviar, recado, produtos }) => {
/* -------- arquivo .xlsx: um zip sem compressão com as planilhas em XML -------- */
const TAB = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = TAB[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(arqs) {
  const partes = [], indice = [], enc = new TextEncoder();
  let pos = 0, tam = 0;
  for (const [nome, txt] of arqs) {
    const n = enc.encode(nome), d = enc.encode(txt);
    /* campos comuns aos dois cabeçalhos: versão, UTF-8, sem compressão, data fixa, crc e tamanhos */
    const comum = new DataView(new ArrayBuffer(26));
    comum.setUint16(0, 20, true); comum.setUint16(2, 0x800, true); comum.setUint16(8, 0x21, true);
    comum.setUint32(10, crc(d), true); comum.setUint32(14, d.length, true); comum.setUint32(18, d.length, true); comum.setUint16(22, n.length, true);
    const c = new Uint8Array(comum.buffer);
    partes.push(new Uint8Array([80, 75, 3, 4]), c, n, d);
    const fim = new DataView(new ArrayBuffer(14)); fim.setUint32(10, pos, true);
    indice.push(new Uint8Array([80, 75, 1, 2, 20, 0]), c, new Uint8Array(fim.buffer), n);
    pos += 30 + n.length + d.length; tam += 46 + n.length;
  }
  const f = new DataView(new ArrayBuffer(22));
  f.setUint32(0, 0x06054b50, true); f.setUint16(8, arqs.length, true); f.setUint16(10, arqs.length, true); f.setUint32(12, tam, true); f.setUint32(16, pos, true);
  return new Blob([...partes, ...indice, f.buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const x = (s) => String(s).replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const col = (i) => String.fromCharCode(65 + i);
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const NS = 'http://schemas.openxmlformats.org/', REL = NS + 'officeDocument/2006/relationships';
/** abas: [{ nome, colunas: [[título, largura, 'texto' | 'numero' | 'reais']], linhas }] */
function excel(abas) {
  const cel = (v, c, l, tipo) => {
    const r = col(c) + l;
    if (v === '' || v == null) return '';
    if (typeof v === 'number') return `<c r="${r}" s="${tipo === 'reais' ? 2 : 0}"><v>${v}</v></c>`;
    return `<c r="${r}" t="inlineStr"${l === 1 ? ' s="1"' : ''}><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  };
  const folha = (a) => `${XML}<worksheet xmlns="${NS}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${a.colunas.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c[1]}" customWidth="1"/>`).join('')}</cols><sheetData>${[a.colunas.map((c) => c[0]), ...a.linhas].map((l, i) => `<row r="${i + 1}">${l.map((v, c) => cel(v, c, i + 1, a.colunas[c][2])).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${col(a.colunas.length - 1)}${a.linhas.length + 1}"/></worksheet>`;
  return zip([
    ['[Content_Types].xml', `${XML}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${abas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${XML}<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${XML}<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${REL}"><sheets>${abas.map((a, i) => `<sheet name="${x(a.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${XML}<Relationships xmlns="${NS}package/2006/relationships">${abas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${abas.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${XML}<styleSheet xmlns="${NS}spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0D2530"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...abas.map((a, i) => [`xl/worksheets/sheet${i + 1}.xml`, folha(a)]),
  ]);
}
function baixar(blob, nome) {
  const a = el('a', { href: URL.createObjectURL(blob), download: nome });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/* -------- datas sempre no horário de Brasília -------- */
const FUSO = { timeZone: 'America/Sao_Paulo' };
const iso = (d) => d.toLocaleDateString('sv-SE', FUSO);
const dia = (t) => new Date(t * 1000).toLocaleDateString('pt-BR', FUSO);
const hora = (t) => new Date(t * 1000).toLocaleTimeString('pt-BR', { ...FUSO, hour: '2-digit', minute: '2-digit' });
const reais = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const hoje = iso(new Date());

/* -------- produtos -------- */
$('#baixarProdutos').onclick = () => {
  const l = produtos();
  baixar(excel([{
    nome: 'Produtos',
    colunas: [['Produto', 44], ['Categoria', 20], ['Gramatura', 13], ['Preço da unidade', 17, 'reais'], ['Unidades por caixa', 19, 'numero'], ['Preço da caixa', 16, 'reais'], ['Situação', 13], ['Destaque', 11]],
    linhas: l.map((p) => [p.n, p.c, p.v, p.un ? p.un / 100 : '', p.cx || '', p.un && p.cx ? p.caixa / 100 : '', p.situacao, p.destaque ? 'Sim' : 'Não']),
  }]), `produtos-dukky-${hoje}.xlsx`);
  recado('Relatório de produtos baixado.');
};

/* -------- pedidos -------- */
const COMO = { entrega: 'Entrega grátis em Ipatinga', retirada: 'Retirada', fora: 'Outra cidade, a combinar' };
const de = $('#pedDe'), ate = $('#pedAte');
de.value = hoje.slice(0, 8) + '01'; ate.value = hoje;
let pedidos = [], vez = 0;
const qtd = (i) => (i.cx ? `${i.q} ${i.q === 1 ? 'caixa' : 'caixas'} com ${i.cx}` : `${i.q} ${i.kit ? (i.q === 1 ? 'kit' : 'kits') : i.q === 1 ? 'unidade' : 'unidades'}`);
function mostrar() {
  const n = pedidos.length;
  $('#pedResumo').textContent = n ? `${n} ${n === 1 ? 'pedido enviado' : 'pedidos enviados'}, somando ${reais(pedidos.reduce((s, p) => s + p.total, 0))}.` : 'Nenhum pedido neste período.';
  $('#baixarPedidos').disabled = !n;
  $('#pedLista').replaceChildren(...pedidos.map((p) => el('details', { className: 'ped' },
    el('summary', {}, el('b', { textContent: 'Nº ' + p.c }), el('span', { textContent: `${dia(p.t)}, ${hora(p.t)}` }), el('span', { textContent: p.nome || 'Sem nome' }), el('b', { textContent: reais(p.total) })),
    el('p', { textContent: COMO[p.como] }),
    el('ul', {}, ...p.itens.map((i) => el('li', { textContent: `${i.n} (${i.v}): ${qtd(i)}, ${reais(i.valor)}` }))),
    botao('Apagar pedido', 'perigo', async () => {
      if (!confirm(`Apagar o pedido ${p.c} dos relatórios? Não dá para desfazer.`)) return;
      try { await enviar('apagar-pedido', { codigo: p.c, quando: p.t }); recado('Pedido apagado.'); await buscar(); } catch (e) { recado(e.message); }
    }))));
}
async function buscar() {
  const v = ++vez;
  $('#pedResumo').textContent = 'Buscando…'; $('#baixarPedidos').disabled = true;
  try {
    const r = await enviar('pedidos', { de: de.value, ate: ate.value });
    if (v !== vez) return;
    pedidos = r.pedidos; mostrar();
  } catch (e) { if (v === vez) { pedidos = []; $('#pedLista').replaceChildren(); $('#pedResumo').textContent = e.message; } }
}
de.onchange = ate.onchange = buscar;
$('#baixarPedidos').onclick = () => {
  baixar(excel([
    { nome: 'Pedidos', colunas: [['Pedido', 11], ['Data', 12], ['Hora', 8], ['Cliente', 30], ['Recebimento', 28], ['Total', 15, 'reais']],
      linhas: pedidos.map((p) => [p.c, dia(p.t), hora(p.t), p.nome, COMO[p.como], p.total / 100]) },
    { nome: 'Itens', colunas: [['Pedido', 11], ['Data', 12], ['Produto', 44], ['Gramatura', 13], ['Compra', 14], ['Quantidade', 13, 'numero'], ['Total de unidades', 18, 'numero'], ['Valor', 15, 'reais']],
      linhas: pedidos.flatMap((p) => p.itens.map((i) => [p.c, dia(p.t), i.n, i.v, i.cx ? 'Caixa com ' + i.cx : i.kit ? 'Kit com ' + i.kit : 'Unidade', i.q, i.q * (i.cx || i.kit || 1), i.valor / 100])) },
  ]), `pedidos-dukky-${de.value}-a-${ate.value}.xlsx`);
  recado('Relatório de pedidos baixado.');
};

/* -------- abas -------- */
const abas = document.querySelectorAll('.abas button');
const abrirAba = () => {
  const rel = location.hash === '#relatorios';
  $('#abaSite').hidden = rel; $('#abaRel').hidden = !rel;
  abas.forEach((b) => b.setAttribute('aria-pressed', (b.dataset.aba === 'relatorios') === rel));
  if (rel) buscar();
};
abas.forEach((b) => (b.onclick = () => { history.replaceState(null, '', b.dataset.aba ? '#' + b.dataset.aba : location.pathname); abrirAba(); }));
abrirAba();
};
