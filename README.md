# Dukky Gannbas · Site

Site institucional da Dukky Gannbas, fabricante de produtos de limpeza em Santana do Paraíso (MG).

## Estrutura
- `index.html`: página inicial (galão 3D, fábrica, carrossel de destaques, linhas, kits, dúvidas, contato).
- `produtos.html`: todos os produtos, com filtro por categoria (ex.: `produtos.html#Pisos`).
- `assets/dados.js`: **contatos e lista de produtos** (é aqui que se edita no dia a dia).
- `assets/style.css`: visual do site.
- `assets/site.js`: código comum às páginas.
- `assets/galao3d.js`: cena 3D (Three.js via CDN) com o galão e o rótulo.
- `assets/rotulo-flor-do-nilo.jpg`: rótulo usado no galão 3D (gerado do PDF).
- `assets/logo.svg`, `assets/logo-flor.svg`, `assets/favicon.png`: logo da marca.

## Como editar
Em `assets/dados.js`:
- `CONFIG`: WhatsApp, Instagram, endereço e e-mails.
- `PRODUTOS`: cada produto usa o `id` da foto no Google Drive (a pasta precisa estar compartilhada como "qualquer pessoa com o link") ou `src` com o caminho de uma imagem, ex.: `assets/produtos/tomket.jpg`. `destaque: true` coloca o produto no carrossel da página inicial.

Foto da fábrica: procure `TROCAR:` no `index.html`.
Trocar o rótulo do galão 3D: substitua `assets/rotulo-flor-do-nilo.jpg` por outra imagem na proporção 4:5.

## Publicar na Hostinger
hPanel → Sites → Gerenciar → Avançado → Git: este repositório, branch `main`, diretório `public_html`. Com o deploy automático ligado, cada push atualiza o site.
