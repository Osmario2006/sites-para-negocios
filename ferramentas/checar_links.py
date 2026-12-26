#!/usr/bin/env python3
"""Confere os links e os arquivos do site antes de publicar.

Uso, na pasta do site:
    python3 ferramentas/checar_links.py              confere só os arquivos daqui
    python3 ferramentas/checar_links.py --externos   testa também os endereços da internet

O que ele confere:
    1. se todo arquivo citado nas páginas e no CSS existe
    2. se todo link com # leva a uma parte que existe na página
    3. se todo link de WhatsApp vai para o número certo e leva mensagem
    4. se todo link de fora abre em outra aba, com proteção
    5. se as duas demonstrações estão no lugar
    6. se sobrou imagem ou vídeo que nenhuma página usa
"""
import html
import pathlib
import re
import sys
import urllib.error
import urllib.request

RAIZ = pathlib.Path(__file__).resolve().parent.parent
BASE = "/sites-para-negocios/"        # pasta do site no GitHub Pages (usada na 404.html)
WHATSAPP = "https://wa.me/557981294983?text="
DEMOS = ["demos/petshop/index.html", "demos/estetica/index.html"]

falhas = []
usados = set()      # arquivos citados em alguma página
externos = {}       # endereço de fora -> página onde aparece


def ids_da_pagina(pagina):
    return set(re.findall(r'\sid="([^"]+)"', pagina.read_text(encoding="utf-8")))


def conferir_arquivo(origem, endereco):
    """Confere um endereço daqui: o arquivo e, se tiver, a parte depois do #."""
    caminho, _, ancora = endereco.partition("#")
    caminho = caminho.split("?")[0]
    if caminho.startswith(BASE):
        alvo = RAIZ / caminho[len(BASE):]
    elif caminho:
        alvo = origem.parent / caminho
    else:
        alvo = origem
    alvo = alvo.resolve()
    if alvo.is_dir():
        alvo = alvo / "index.html"
    if not alvo.exists():
        falhas.append(f"{origem.name}: arquivo não encontrado: {endereco}")
        return
    usados.add(alvo)
    if ancora and ancora not in ids_da_pagina(alvo):
        falhas.append(f"{origem.name}: não existe a parte #{ancora}")


def conferir_link_de_fora(origem, etiqueta, endereco):
    if "wa.me" in endereco and (not endereco.startswith(WHATSAPP) or endereco == WHATSAPP):
        falhas.append(f"{origem.name}: link de WhatsApp com número errado ou sem mensagem: {endereco}")
    if 'target="_blank"' not in etiqueta or "noopener" not in etiqueta:
        falhas.append(f"{origem.name}: falta target ou rel no link {endereco}")
    externos.setdefault(endereco, origem.name)


def conferir_pagina(pagina):
    texto = re.sub(r"<!--.*?-->", "", pagina.read_text(encoding="utf-8"), flags=re.S)
    for etiqueta in re.findall(r"<(?:a|link|img|source|script|span|div)\b[^>]*>", texto):
        enderecos = re.findall(r'\b(?:href|src|data-video|data-video-largo)="([^"]*)"', etiqueta)
        for lista in re.findall(r'\bsrcset="([^"]*)"', etiqueta):
            enderecos += [parte.split()[0] for parte in lista.split(",")]
        for endereco in map(html.unescape, enderecos):
            if not endereco:
                falhas.append(f"{pagina.name}: endereço vazio em {etiqueta[:60]}")
            elif endereco.startswith("http"):
                if etiqueta.startswith("<a"):
                    conferir_link_de_fora(pagina, etiqueta, endereco)
            else:
                conferir_arquivo(pagina, endereco)
    # imagem de compartilhamento e logo são citadas com o endereço completo do site
    for citado in re.findall(r"https://[^\"\s]+" + re.escape(BASE) + r"(img/[^\"\s]+)", texto):
        conferir_arquivo(RAIZ / pagina.name, citado)


def conferir_css(arquivo):
    for endereco in re.findall(r'url\("([^"]+)"\)', arquivo.read_text(encoding="utf-8")):
        if not endereco.startswith("data:"):
            conferir_arquivo(arquivo, endereco)


def testar_na_internet():
    for endereco, pagina in externos.items():
        if "wa.me" in endereco:
            continue
        pedido = urllib.request.Request(endereco, method="HEAD", headers={"User-Agent": "checar-links/2.0"})
        try:
            urllib.request.urlopen(pedido, timeout=15)
        except urllib.error.HTTPError as erro:
            if erro.code not in (403, 405, 429):      # alguns sites recusam robôs, mas abrem para pessoas
                falhas.append(f"{pagina}: erro {erro.code} em {endereco}")
        except Exception as erro:
            falhas.append(f"{pagina}: sem resposta ({erro.__class__.__name__}) em {endereco}")


for pagina in sorted(RAIZ.glob("*.html")):
    conferir_pagina(pagina)
for arquivo in sorted(RAIZ.glob("css/*.css")):
    conferir_css(arquivo)
for demo in DEMOS:
    if not (RAIZ / demo).exists():
        falhas.append(f"demonstração não encontrada: {demo}")
for pasta in ("img", "video", "fontes"):
    for arquivo in sorted((RAIZ / pasta).rglob("*")):
        if arquivo.is_file() and arquivo.suffix != ".txt" and arquivo not in usados:
            falhas.append(f"arquivo sem uso: {arquivo.relative_to(RAIZ)}")
if "--externos" in sys.argv:
    testar_na_internet()

if falhas:
    print("\n".join(falhas))
    sys.exit(1)
print(f"Tudo certo: {len(usados)} arquivos citados, {len(externos)} endereços de fora, nada quebrado.")
