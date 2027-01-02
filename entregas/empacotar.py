"""Gera o zip do site. Uso: python3 empacotar.py destino.zip

A hospedagem manda o navegador guardar os arquivos por 90 dias. Por isso cada arquivo leva no
endereço um código do conteúdo (app.js?v=...): mudou o arquivo, mudou o endereço, o celular baixa de novo.
"""
import hashlib, pathlib, re, sys, zipfile

pasta = pathlib.Path(__file__).parent
ARQUIVOS = 'index.html style.css app.js dados.js config.js municipios.js sw.js manifest.json icone.png capa.webp capa-celular.webp'.split()
pagina = pasta / 'index.html'
html = pagina.read_text()
for nome in ('style.css', 'config.js', 'dados.js', 'municipios.js', 'app.js'):
    codigo = hashlib.sha256((pasta / nome).read_bytes()).hexdigest()[:10]
    html, n = re.subn(r'((?:src|href)=")%s(?:\?v=\w+)?"' % re.escape(nome), r'\g<1>%s?v=%s"' % (nome, codigo), html)
    assert n == 1, nome
pagina.write_text(html)
with zipfile.ZipFile(sys.argv[1], 'w', zipfile.ZIP_DEFLATED) as z:
    for nome in ARQUIVOS:
        z.write(pasta / nome, nome)
