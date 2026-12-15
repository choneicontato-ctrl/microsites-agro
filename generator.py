import html
import json
import os
import sys
from datetime import date
from pathlib import Path

if len(sys.argv) < 2:
    print("Uso: python generator.py <caminho-do-json>")
    sys.exit(1)

config_path = Path(sys.argv[1])
config = json.loads(config_path.read_text(encoding="utf-8"))

out_dir = Path.cwd() / "dist" / config["slug"]
out_dir.mkdir(parents=True, exist_ok=True)


def esc(val: str = "") -> str:
    return html.escape(str(val), quote=True)


adsense_id = config.get("adsenseId", "")
adsense_script = (
    f'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={esc(adsense_id)}" crossorigin="anonymous"></script>'
    if adsense_id
    else ""
)

faq_schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
        {
            "@type": "Question",
            "name": f["question"],
            "acceptedAnswer": {"@type": "Answer", "text": f["answer"]},
        }
        for f in config["faqs"]
    ],
}


def layout(page_title: str, page_desc: str, canonical_path: str, body_html: str, extra_head: str = "") -> str:
    year = date.today().year
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{esc(page_title)}</title>
  <meta name="description" content="{esc(page_desc)}">
  <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
  <link rel="canonical" href="{esc(config['siteUrl'])}{canonical_path}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="{esc(page_title)}">
  <meta property="og:description" content="{esc(page_desc)}">
  <meta property="og:url" content="{esc(config['siteUrl'])}{canonical_path}">
  <meta property="og:locale" content="pt_BR">
  <link rel="stylesheet" href="/styles.css">
  {adsense_script}
  {extra_head}
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a href="/" class="brand">{esc(config['siteName'])}</a>
      <nav class="nav">
        <a href="/">Início</a>
        <a href="/sobre.html">Sobre</a>
        <a href="/contato.html">Contato</a>
      </nav>
    </div>
  </header>
  <main class="container">
    {body_html}
  </main>
  <footer class="site-footer">
    <div class="container footer-inner">
      <p>&copy; {year} {esc(config['siteName'])} — Conteúdo independente para o produtor rural.</p>
      <div class="footer-links">
        <a href="/sobre.html">Sobre</a>
        <a href="/privacidade.html">Política de Privacidade</a>
        <a href="/termos.html">Termos de Uso</a>
        <a href="/contato.html">Contato</a>
      </div>
    </div>
  </footer>
</body>
</html>"""


products = config.get("products", [])
products_rows = "".join(
    f"""<tr>
      <td><strong>{esc(p['name'])}</strong></td>
      <td>{esc(p['bestFor'])}</td>
      <td>{esc(p['power'])}</td>
      <td>{esc(p['flow'])}</td>
      <td class="cta-cell">
        <a class="btn btn-shopee" href="{esc(p['shopeeUrl'])}" rel="nofollow sponsored noopener" target="_blank">Ver na Shopee</a>
        <a class="btn btn-ml" href="{esc(p['mlUrl'])}" rel="nofollow sponsored noopener" target="_blank">Mercado Livre</a>
      </td>
    </tr>"""
    for p in products
)

products_html = (
    f"""<section class="card-section" aria-labelledby="comparativo">
      <h2 id="comparativo">Melhores Opções Recomendadas (Shopee e Mercado Livre)</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Modelo / Tipo</th>
              <th>Indicado Para</th>
              <th>Potência</th>
              <th>Vazão</th>
              <th>Onde Comprar</th>
            </tr>
          </thead>
          <tbody>{products_rows}</tbody>
        </table>
      </div>
    </section>"""
    if products
    else ""
)

faqs_html = "\n".join(
    f"""<article class="faq-card" id="duvida-{idx + 1}">
      <h3>{idx + 1}. {esc(f['question'])}</h3>
      <p>{esc(f['answer'])}</p>
      {f'<p class="tip"><strong>Dica prática:</strong> {esc(f["tip"])}</p>' if f.get("tip") else ""}
      <div class="cta-row">
        <a class="btn btn-shopee" href="{esc(f['shopeeUrl'])}" rel="nofollow sponsored noopener" target="_blank">Ofertas na Shopee</a>
        <a class="btn btn-ml" href="{esc(f['mlUrl'])}" rel="nofollow sponsored noopener" target="_blank">Ofertas no Mercado Livre</a>
      </div>
    </article>"""
    for idx, f in enumerate(config["faqs"])
)

index_body = f"""
  <section class="hero">
    <span class="badge">{esc(config['hero']['badge'])}</span>
    <h1>{esc(config['hero']['headline'])}</h1>
    <p class="lead">{esc(config['hero']['subheadline'])}</p>
    <p class="meta">Atualizado em {esc(config['updatedAt'])} • Por {esc(config['author'])}</p>
  </section>
  {products_html}
  <section class="faq-list" aria-labelledby="duvidas-frequentes">
    <h2 id="duvidas-frequentes">Principais Dúvidas Respondidas</h2>
    {faqs_html}
  </section>
"""

styles_css = """:root {
  --bg: #f7f9f7;
  --surface: #ffffff;
  --text: #1b241d;
  --muted: #4b5a4e;
  --primary: #1f6f3f;
  --primary-dark: #15522d;
  --shopee: #ee4d2d;
  --ml: #2d3277;
  --border: #dce4dd;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.65;
}
.container { max-width: 960px; margin: 0 auto; padding: 0 16px; }
.site-header { background: var(--surface); border-bottom: 1px solid var(--border); }
.header-inner { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; gap: 12px; flex-wrap: wrap; }
.brand { font-weight: 800; font-size: 1.15rem; color: var(--primary); text-decoration: none; }
.nav { display: flex; gap: 16px; }
.nav a { color: var(--text); text-decoration: none; font-weight: 500; }
.nav a:hover { color: var(--primary); }
.hero { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 28px 24px; margin: 24px 0; }
.badge { display: inline-block; background: #e6f4ea; color: var(--primary-dark); font-size: 0.82rem; font-weight: 700; padding: 4px 10px; border-radius: 999px; }
h1 { font-size: clamp(1.6rem, 3vw, 2.2rem); line-height: 1.25; margin: 12px 0; }
.lead { font-size: 1.08rem; color: var(--muted); margin: 0 0 10px; }
.meta { font-size: 0.88rem; color: var(--muted); margin: 0; }
.card-section, .faq-card, .page-card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 20px; }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.95rem; }
th, td { text-align: left; padding: 12px 10px; border-bottom: 1px solid var(--border); }
th { background: #f1f5f2; }
.cta-cell, .cta-row { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
.btn { display: inline-block; padding: 9px 14px; border-radius: 8px; font-weight: 700; font-size: 0.9rem; text-decoration: none; color: #fff; }
.btn-shopee { background: var(--shopee); }
.btn-ml { background: var(--ml); }
.btn:hover { opacity: 0.92; }
.tip { background: #f1f8f3; border-left: 4px solid var(--primary); padding: 10px 14px; border-radius: 6px; margin: 12px 0; }
.site-footer { border-top: 1px solid var(--border); background: var(--surface); margin-top: 40px; padding: 20px 0; font-size: 0.9rem; color: var(--muted); }
.footer-inner { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
.footer-links { display: flex; gap: 14px; flex-wrap: wrap; }
.footer-links a { color: var(--muted); text-decoration: none; }
.footer-links a:hover { text-decoration: underline; }
"""

(out_dir / "styles.css").write_text(styles_css, encoding="utf-8")
(out_dir / "index.html").write_text(
    layout(
        config["title"],
        config["description"],
        "/",
        index_body,
        f'<script type="application/ld+json">{json.dumps(faq_schema, ensure_ascii=False)}</script>',
    ),
    encoding="utf-8",
)

static_pages = [
    (
        "sobre.html",
        f"Sobre - {config['siteName']}",
        f"Saiba mais sobre o {config['siteName']}.",
        f'<section class="page-card"><h1>Sobre o {esc(config["siteName"])}</h1><p>Somos um portal independente focado em responder dúvidas reais de quem vive na fazenda, roça e chácara. Analisamos perguntas frequentes de produtores rurais e indicamos equipamentos com bom custo-benefício na Shopee e no Mercado Livre.</p><p>Transparência: alguns links presentes neste site são links de afiliado. Ao comprar através deles, podemos receber uma pequena comissão sem nenhum custo extra para você.</p></section>',
    ),
    (
        "privacidade.html",
        f"Política de Privacidade - {config['siteName']}",
        f"Política de privacidade do {config['siteName']}.",
        '<section class="page-card"><h1>Política de Privacidade</h1><p>Respeitamos a sua privacidade. Este site pode utilizar cookies essenciais e cookies de terceiros (como Google AdSense e Google Analytics) para melhorar a experiência de navegação e exibir anúncios relevantes.</p><p>Você pode desativar os cookies a qualquer momento nas configurações do seu navegador.</p></section>',
    ),
    (
        "termos.html",
        f"Termos de Uso - {config['siteName']}",
        f"Termos e condições de uso do {config['siteName']}.",
        '<section class="page-card"><h1>Termos de Uso</h1><p>As informações publicadas neste site têm caráter informativo e educacional. Sempre consulte o manual do fabricante e um profissional qualificado antes de realizar instalações elétricas ou hidráulicas em sua propriedade.</p></section>',
    ),
    (
        "contato.html",
        f"Contato - {config['siteName']}",
        f"Entre em contato com a equipe do {config['siteName']}.",
        f'<section class="page-card"><h1>Contato</h1><p>Tem alguma dúvida ou sugestão de produto rural para analisarmos? Envie um e-mail para: <strong>{esc(config["email"])}</strong>.</p></section>',
    ),
]

for fname, ptitle, pdesc, pbody in static_pages:
    (out_dir / fname).write_text(layout(ptitle, pdesc, f"/{fname}", pbody), encoding="utf-8")

urls = ["/", "/sobre.html", "/privacidade.html", "/termos.html", "/contato.html"]
sitemap = (
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "\n".join(f"  <url><loc>{esc(config['siteUrl'])}{u}</loc><lastmod>{esc(config['updatedAt'])}</lastmod></url>" for u in urls)
    + "\n</urlset>\n"
)
(out_dir / "sitemap.xml").write_text(sitemap, encoding="utf-8")
(out_dir / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {config['siteUrl']}/sitemap.xml\n", encoding="utf-8")

print(f"Micro-site gerado com sucesso em: {out_dir}")
