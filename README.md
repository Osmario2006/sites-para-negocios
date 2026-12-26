# OWS | Osmário Web Solutions

Site de apresentação e portfólio da OWS, de Aracaju: https://osmario2006.github.io/sites-para-negocios/

HTML, CSS e JavaScript puros. Não precisa instalar nada: é só editar e enviar para o GitHub.

## Onde mexer

| Quero mudar | Arquivo |
|---|---|
| Textos, preços, dúvidas, links e mensagens do WhatsApp | `index.html` |
| Cores, tamanhos e espaços | `css/estilo.css` (as cores ficam no começo) |
| Vídeos, barra do celular e montador de mensagem | `js/site.js` |
| Fotos e vídeos dos trabalhos | `img/trabalhos/` e `video/` |
| Página de privacidade | `privacidade.html` |

## Antes de publicar

1. Rode `python3 ferramentas/checar_links.py`. Ele avisa se algum link ou arquivo está faltando.
2. Se mudou o CSS ou o JavaScript, troque a data no fim do endereço deles (`?v=2026-12-26`). Sem isso, quem já visitou continua vendo a versão antiga.
3. Envie para o ramo `main`. O site atualiza em um ou dois minutos.

## Demonstrações

`demos/petshop/` e `demos/estetica/` são cópias de sites reais, sem o nome, a logo e os contatos das empresas. Nenhuma mensagem é enviada por elas, e o Google não as mostra na busca.

As fontes são livres (licença OFL, em `fontes/`).
