# Dukky Gannbas · Site

Site institucional da Dukky Gannbas, fabricante de produtos de limpeza em Santana do Paraíso (MG).

## Estrutura
- `index.html`: o site inteiro (HTML, CSS e a cena 3D com Three.js via CDN).

## Como editar
No topo do `<script>` do `index.html`:
- `CONFIG`: WhatsApp, Instagram, endereço e e-mails.
- `PRODUTOS`: lista de produtos. Cada um usa o `id` da foto no Google Drive (a pasta precisa estar compartilhada como "qualquer pessoa com o link") ou um `src` com o link de qualquer imagem.

Foto da fábrica: procure `TROCAR:` no `index.html`.

## Publicar na Hostinger
hPanel → Sites → Gerenciar → Avançado → Git: informe este repositório, branch `main` e diretório `public_html`. Ative o deploy automático para atualizar a cada push.
