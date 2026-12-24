# Dukky Gannbas · Site

Site institucional da Dukky Gannbas, fabricante de produtos de limpeza em Santana do Paraíso (MG).

## Estrutura
- `index.html`: página inicial (Limpa Vidros ALPHA X em 3D, capítulo da fórmula, fábrica, carrossel de destaques, linhas, kits, dúvidas, contato).
- `produtos.html`: todos os produtos, com filtro por categoria (ex.: `produtos.html#Pisos`).
- `assets/dados.js`: **contatos e lista de produtos** (é aqui que se edita no dia a dia).
- `assets/style.css`: visual do site.
- `assets/site.js`: código comum às páginas.
- `assets/cena3d.js`: cena 3D guiada pela rolagem (Three.js via CDN): frasco ALPHA X com gatilho, fitas de líquido, moléculas da fórmula (fundo escurece), névoa do spray, pétalas caindo e espelho d'água.
- `assets/rotulo-alpha-x.jpg`: rótulo do frasco 3D (planificado a partir da foto do produto).
- `assets/rotulo-lavanda-blue.jpg`: rótulo oficial do Lavanda Blue (gerado do PDF).
- `assets/rotulo-flor-do-nilo.jpg`: rótulo oficial do Flor do Nilo (gerado do PDF).
- `assets/logo.svg`, `assets/logo-flor.svg`, `assets/favicon.png`: logo da marca.

## Como editar
Em `assets/dados.js`:
- `CONFIG`: WhatsApp, Instagram, endereço e e-mails.
- `PRODUTOS`: cada produto usa o `id` da foto no Google Drive (a pasta precisa estar compartilhada como "qualquer pessoa com o link") ou `src` com o caminho de uma imagem, ex.: `assets/produtos/tomket.jpg`. `destaque: true` coloca o produto no carrossel da página inicial.

Foto da fábrica: procure `TROCAR:` no `index.html`.
Trocar o rótulo do frasco 3D: substitua `assets/rotulo-alpha-x.jpg` (o rótulo cobre 154° da volta do frasco) ou mude `data-rotulo` no `<canvas id="scene">` do `index.html`.
Os capítulos 3D são as seções com `data-cena` no `index.html`; as posições do frasco em cada uma (`topo`, `formula`, `spray`, `ritual`) ficam no objeto `K` de `assets/cena3d.js`.

## Publicar na Hostinger
hPanel → Sites → Gerenciar → Avançado → Git: este repositório, branch `main`, diretório `public_html`. Com o deploy automático ligado, cada push atualiza o site.

## Artes vetoriais
- `arte/rotulo-floral-1l/`: rótulo Desodorante Floral Festa das Flores 1 L, redesenhado em vetor a partir da foto (SVG e PDF, textos em curvas). **Antes de imprimir:** trocar o código de barras provisório (`0000000000000`) e conferir os textos legais do painel lateral.
