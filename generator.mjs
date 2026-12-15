import fs from 'node:fs';
import path from 'node:path';

const siteConfigPath = process.argv[2];
if (!siteConfigPath) {
  console.error('Uso: node generator.mjs <caminho-do-json>');
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(siteConfigPath, 'utf-8'));
const outDir = path.join(process.cwd(), 'dist', config.slug);
fs.mkdirSync(outDir, { recursive: true });

const esc = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const slugify = (str = '') =>
  String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

const themes = [
  { name: 'furrow-campo', bg: '#f6f5f0', surface: '#ffffff', text: '#1c2419', primary: '#2d5a27', primaryDark: '#1e3f1a', headerBg: '#1c2419', headerText: '#e9efe6' },
  { name: 'cobalt-solar', bg: '#f4f7fb', surface: '#ffffff', text: '#0f172a', primary: '#1d4ed8', primaryDark: '#1e3a8a', headerBg: '#0f172a', headerText: '#fbbf24' },
  { name: 'vantage-obra', bg: '#f8f7f5', surface: '#ffffff', text: '#1c1917', primary: '#c2410c', primaryDark: '#9a3412', headerBg: '#1c1917', headerText: '#fb923c' },
  { name: 'refract-araguaia', bg: '#f0f9ff', surface: '#ffffff', text: '#0c4a6e', primary: '#0284c7', primaryDark: '#0369a1', headerBg: '#082f49', headerText: '#38bdf8' },
  { name: 'hedgerow-terra', bg: '#faf8f5', surface: '#ffffff', text: '#292524', primary: '#854d0e', primaryDark: '#713f12', headerBg: '#422006', headerText: '#fde047' },
  { name: 'dusk-serrado', bg: '#f5f5f7', surface: '#ffffff', text: '#18181b', primary: '#4338ca', primaryDark: '#312e81', headerBg: '#18181b', headerText: '#a5b4fc' },
  { name: 'studio-limpo', bg: '#fafafa', surface: '#ffffff', text: '#171717', primary: '#0f766e', primaryDark: '#115e59', headerBg: '#ffffff', headerText: '#0f766e' },
  { name: 'atelier-ouro', bg: '#fcfaf7', surface: '#ffffff', text: '#27272a', primary: '#b45309', primaryDark: '#78350f', headerBg: '#27272a', headerText: '#fcd34d' },
];

const slugHash = [...config.slug].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
const theme = themes[slugHash % themes.length];

const storefrontUrl = `https://collshp.com/tradicaoagronegocio?view=storefront&utm_source=microsite&utm_medium=${esc(config.slug)}`;

const adsenseSlot = config.adsenseId
  ? `<div class="ad-slot" aria-label="Publicidade"><ins class="adsbygoogle" style="display:block; text-align:center;" data-ad-layout="in-article" data-ad-format="fluid" data-ad-client="${esc(config.adsenseId)}"></ins><script>(adsbygoogle = window.adsbygoogle || []).push({});</script></div>`
  : '';

const adsenseScript = config.adsenseId
  ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(config.adsenseId)}" crossorigin="anonymous"></script>`
  : '';

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: config.faqs.map((f) => ({
    '@type': 'Question',
    name: f.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: f.answer,
    },
  })),
};

const layout = (pageTitle, pageDesc, canonicalPath, bodyHtml, extraHead = '') => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(pageTitle)}</title>
  <meta name="description" content="${esc(pageDesc)}">
  <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
  <meta name="google-site-verification" content="55kuE0sP2Dtukig7tH_zu-eEFMsD9rKQxQ2kDETUZsQ">
  <link rel="canonical" href="${esc(config.siteUrl)}${canonicalPath}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(pageTitle)}">
  <meta property="og:description" content="${esc(pageDesc)}">
  <meta property="og:url" content="${esc(config.siteUrl)}${canonicalPath}">
  <meta property="og:locale" content="pt_BR">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/styles.css">
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PT9L85VM"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());</script>
  ${adsenseScript}
  ${extraHead}
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-5C6RFDL28T"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-5C6RFDL28T');</script>
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a href="/" class="brand">${esc(config.siteName)}</a>
      <nav class="nav">
        <a href="/">Início</a>
        <a href="/sobre.html">Sobre</a>
        <a href="/contato.html">Contato</a>
      </nav>
    </div>
  </header>
  <main class="container">
    ${bodyHtml}
  </main>
  <footer class="site-footer">
    <div class="container footer-inner">
      <p>&copy; ${new Date().getFullYear()} ${esc(config.siteName)} — Conteúdo independente para o produtor rural.</p>
      <div class="footer-links">
        <a href="/sobre.html">Sobre</a>
        <a href="/privacidade.html">Política de Privacidade</a>
        <a href="/termos.html">Termos de Uso</a>
        <a href="/contato.html">Contato</a>
      </div>
    </div>
  </footer>
  <div id="lgpd-banner" class="lgpd-banner" style="display:none;">
    <span>Usamos cookies para melhorar sua experiência e exibir anúncios relevantes (LGPD). <a href="/privacidade.html">Saiba mais</a>.</span>
    <button type="button" onclick="localStorage.setItem('lgpd_ok','1');document.getElementById('lgpd-banner').style.display='none';">Aceitar</button>
  </div>
  <script>if(!localStorage.getItem('lgpd_ok')){document.getElementById('lgpd-banner').style.display='flex';}</script>
</body>
</html>`;

const productsHtml = config.products?.length
  ? `<section class="card-section" aria-labelledby="comparativo">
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
          <tbody>
            ${config.products
              .map(
                (p) => `<tr>
              <td>
                ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" class="prod-thumb" loading="lazy">` : ''}
                <strong>${esc(p.name)}</strong>
              </td>
              <td>${esc(p.bestFor)}</td>
              <td>${esc(p.power)}</td>
              <td>${esc(p.flow)}</td>
              <td class="cta-cell">
                <a class="btn btn-shopee" href="${esc(p.shopeeUrl)}" rel="nofollow sponsored noopener" target="_blank">Ver na Shopee</a>
                <a class="btn btn-vitrine" href="${storefrontUrl}" rel="nofollow sponsored noopener" target="_blank">Vitrine Agro (+100)</a>
              </td>
            </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>`
  : '';

const faqsHtml = config.faqs
  .map((f, idx) => {
    const qSlug = slugify(f.question) || `duvida-${idx + 1}`;
    return `<article class="faq-card" id="duvida-${idx + 1}">
      <h3><a href="/${qSlug}.html" class="faq-title-link">${idx + 1}. ${esc(f.question)}</a></h3>
      <p>${esc(f.answer)}</p>
      ${f.tip ? `<p class="tip"><strong>Dica prática:</strong> ${esc(f.tip)}</p>` : ''}
      <div class="cta-row">
        <a class="btn btn-shopee" href="${esc(f.shopeeUrl)}" rel="nofollow sponsored noopener" target="_blank">Ofertas na Shopee</a>
        <a class="btn btn-vitrine" href="${storefrontUrl}" rel="nofollow sponsored noopener" target="_blank">Vitrine Agro (+100)</a>
        <a class="btn btn-read" href="/${qSlug}.html">Ler guia completo</a>
      </div>
    </article>`;
  })
  .join('\n');

const itemListSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: config.title,
  itemListElement: config.faqs.map((f, idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    name: f.question,
    url: `${config.siteUrl}/${slugify(f.question) || `duvida-${idx + 1}`}.html`,
  })),
};

const indexBody = `
  <section class="hero">
    <h1>${esc(config.hero.headline)}</h1>
    <p class="lead">${esc(config.hero.subheadline)}</p>
    <p class="meta">Atualizado em ${esc(config.updatedAt)} • Por ${esc(config.author)}</p>
  </section>

  ${productsHtml}
  ${adsenseSlot}

  <section class="card-section" aria-labelledby="checklist-compra">
    <h2 id="checklist-compra">Checklist Antes de Comprar para Fazenda, Roça ou Chácara</h2>
    <ul>
      <li><strong>Confira a voltagem e potência:</strong> Verifique se a sua propriedade usa rede 110V, 220V, bateria 12V/24V ou energia solar.</li>
      <li><strong>Leia avaliações reais:</strong> Priorize vendedores com Nota Fiscal, garantia nacional e fotos de outros produtores rurais.</li>
      <li><strong>Compare Shopee e Mercado Livre:</strong> Verifique o valor do frete para a sua região rural antes de fechar o pedido.</li>
    </ul>
  </section>

  <section class="faq-list" aria-labelledby="duvidas-frequentes">
    <h2 id="duvidas-frequentes">Principais Dúvidas Respondidas</h2>
    ${faqsHtml}
  </section>

  <section class="card-section" aria-labelledby="guias-relacionados">
    <h2 id="guias-relacionados">Guias Relacionados para Fazenda e Sítio</h2>
    <div class="related-grid">
      <a class="related-link" href="https://bomba-solar-roca.pages.dev">Bomba d'Água Solar para Poço</a>
      <a class="related-link" href="https://cerca-eletrica-rural.pages.dev">Cerca Elétrica Rural e Eletrificador</a>
      <a class="related-link" href="https://rocadeira-rural.pages.dev">Roçadeira a Gasolina para Pasto</a>
      <a class="related-link" href="https://triturador-forrageiro.pages.dev">Triturador Forrageiro e Ensiladeira</a>
    </div>
  </section>
`;

const stylesCss = `:root {
  --bg: ${theme.bg};
  --surface: ${theme.surface};
  --text: ${theme.text};
  --muted: #4b5a4e;
  --primary: ${theme.primary};
  --primary-dark: ${theme.primaryDark};
  --header-bg: ${theme.headerBg};
  --header-text: ${theme.headerText};
  --shopee: #ee4d2d;
  --ml: #2d3277;
  --border: #dce4dd;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: 'Inter', system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.7;
  -webkit-font-smoothing: antialiased;
}
.container { max-width: 1020px; margin: 0 auto; padding: 0 20px; }
.site-header { background: var(--header-bg); border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 50; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
.header-inner { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; gap: 12px; flex-wrap: wrap; }
.brand { font-weight: 800; font-size: 1.2rem; letter-spacing: -0.02em; color: var(--header-text); text-decoration: none; }
.nav { display: flex; gap: 20px; }
.nav a { color: var(--header-text); text-decoration: none; font-weight: 600; font-size: 0.95rem; opacity: 0.9; }
.nav a:hover { opacity: 1; text-decoration: underline; }
.hero { background: var(--surface); border: 1px solid var(--border); border-top: 5px solid var(--primary); border-radius: 14px; padding: 36px 28px; margin: 28px 0; box-shadow: 0 4px 20px rgba(0,0,0,0.04); }
h1 { font-size: clamp(1.75rem, 3.2vw, 2.4rem); font-weight: 800; letter-spacing: -0.025em; line-height: 1.2; margin: 0 0 14px; }
h2 { font-size: 1.35rem; font-weight: 700; letter-spacing: -0.015em; margin-top: 0; }
.lead { font-size: 1.12rem; color: var(--muted); margin: 0 0 14px; max-width: 72ch; }
.meta { font-size: 0.88rem; color: var(--muted); margin: 0; }
.card-section, .faq-card, .page-card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 26px; margin-bottom: 22px; box-shadow: 0 2px 10px rgba(0,0,0,0.03); }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.95rem; }
th, td { text-align: left; padding: 12px 10px; border-bottom: 1px solid var(--border); vertical-align: middle; }
.prod-thumb { width: 64px; height: 64px; object-fit: cover; border-radius: 8px; display: block; margin-bottom: 6px; border: 1px solid var(--border); }
th { background: #f1f5f2; }
.cta-cell, .cta-row { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
.btn { display: inline-block; padding: 9px 14px; border-radius: 8px; font-weight: 700; font-size: 0.9rem; text-decoration: none; color: #fff; }
.btn-shopee { background: var(--shopee); }
.btn-vitrine { background: #1f6f3f; }
.btn:hover { opacity: 0.92; }
.tip { background: #f1f8f3; border-left: 4px solid var(--primary); padding: 10px 14px; border-radius: 6px; margin: 12px 0; }
.related-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-top: 12px; }
.related-link { display: block; padding: 12px 14px; background: #f1f5f2; border: 1px solid var(--border); border-radius: 8px; color: var(--primary-dark); font-weight: 600; text-decoration: none; }
.related-link:hover { background: #e6f4ea; }
.faq-title-link { color: inherit; text-decoration: none; }
.faq-title-link:hover { color: var(--primary); text-decoration: underline; }
.btn-read { background: var(--primary); }
.ad-slot { margin: 20px 0; min-height: 90px; }
.sticky-mobile-cta { display: none; }
@media (max-width: 768px) {
  body { padding-bottom: 68px; }
  .sticky-mobile-cta { display: flex; position: fixed; bottom: 0; left: 0; right: 0; background: #fff; border-top: 1px solid var(--border); padding: 10px 14px; z-index: 998; align-items: center; justify-content: space-between; gap: 10px; box-shadow: 0 -2px 10px rgba(0,0,0,0.08); }
  .sticky-mobile-cta span { font-size: 0.82rem; font-weight: 700; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
}
.lgpd-banner { position: fixed; bottom: 0; left: 0; right: 0; background: #1b241d; color: #fff; padding: 12px 20px; display: flex; justify-content: space-between; align-items: center; gap: 12px; z-index: 999; font-size: 0.9rem; }
.lgpd-banner a { color: #8be0a4; }
.lgpd-banner button { background: var(--primary); color: #fff; border: 0; padding: 8px 14px; border-radius: 6px; font-weight: 700; cursor: pointer; }
.site-footer { border-top: 1px solid var(--border); background: var(--surface); margin-top: 40px; padding: 20px 0; font-size: 0.9rem; color: var(--muted); }
.footer-inner { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
.footer-links { display: flex; gap: 14px; flex-wrap: wrap; }
.footer-links a { color: var(--muted); text-decoration: none; }
.footer-links a:hover { text-decoration: underline; }
`;

fs.writeFileSync(path.join(outDir, 'styles.css'), stylesCss);
fs.writeFileSync(
  path.join(outDir, 'index.html'),
  layout(
    config.title,
    config.description,
    '/',
    indexBody,
    `<script type="application/ld+json">${JSON.stringify(faqSchema)}</script><script type="application/ld+json">${JSON.stringify(itemListSchema)}</script>`
  )
);

const staticPages = [
  {
    file: 'sobre.html',
    title: `Sobre - ${config.siteName}`,
    desc: `Saiba mais sobre o ${config.siteName} e nossa missão de ajudar produtores rurais.`,
    body: `<section class="page-card"><h1>Sobre o ${esc(config.siteName)}</h1><p>Somos um portal independente focado em responder dúvidas reais de quem vive na fazenda, roça e chácara. Analisamos perguntas frequentes de produtores rurais e indicamos equipamentos com bom custo-benefício na Shopee e no Mercado Livre.</p><p>Transparência: alguns links presentes neste site são links de afiliado. Ao comprar através deles, podemos receber uma pequena comissão sem nenhum custo extra para você.</p></section>`,
  },
  {
    file: 'privacidade.html',
    title: `Política de Privacidade - ${config.siteName}`,
    desc: `Política de privacidade e uso de cookies do ${config.siteName}.`,
    body: `<section class="page-card"><h1>Política de Privacidade</h1><p>Respeitamos a sua privacidade. Este site pode utilizar cookies essenciais e cookies de terceiros (como Google AdSense e Google Analytics) para melhorar a experiência de navegação e exibir anúncios relevantes.</p><p>Você pode desativar os cookies a qualquer momento nas configurações do seu navegador.</p></section>`,
  },
  {
    file: 'termos.html',
    title: `Termos de Uso - ${config.siteName}`,
    desc: `Termos e condições de uso do ${config.siteName}.`,
    body: `<section class="page-card"><h1>Termos de Uso</h1><p>As informações publicadas neste site têm caráter informativo e educacional. Sempre consulte o manual do fabricante e um profissional qualificado antes de realizar instalações elétricas ou hidráulicas em sua propriedade.</p></section>`,
  },
  {
    file: 'contato.html',
    title: `Contato - ${config.siteName}`,
    desc: `Entre em contato com a equipe do ${config.siteName}.`,
    body: `<section class="page-card"><h1>Contato</h1><p>Tem alguma dúvida ou sugestão de produto rural para analisarmos? Envie um e-mail para: <strong>${esc(config.email)}</strong>.</p></section>`,
  },
];

for (const p of staticPages) {
  fs.writeFileSync(path.join(outDir, p.file), layout(p.title, p.desc, `/${p.file}`, p.body));
}

const urls = ['/', '/sobre.html', '/privacidade.html', '/termos.html', '/contato.html'];

for (let i = 0; i < config.faqs.length; i++) {
  const f = config.faqs[i];
  const qSlug = slugify(f.question) || `duvida-${i + 1}`;
  const qFile = `${qSlug}.html`;
  urls.push(`/${qFile}`);
  const qBody = `
    <nav class="meta" style="margin-top:20px;"><a href="/">← Voltar para ${esc(config.siteName)}</a></nav>
    <article class="page-card" style="margin-top:14px;">
      <h1>${esc(f.question)}</h1>
      <p class="meta">Atualizado em ${esc(config.updatedAt)} • Por ${esc(config.author)}</p>
      <p style="margin-top:16px;">${esc(f.answer)}</p>
      ${f.tip ? `<p class="tip"><strong>Dica prática:</strong> ${esc(f.tip)}</p>` : ''}
      <section style="margin-top:18px;">
        <h2>Por que verificar esse detalhe antes de comprar?</h2>
        <p>No campo, equipamentos subdimensionados ou instalados sem observar a especificação do fabricante geram perda de rendimento, queima precoce de motor ou desperdício de energia. Sempre confira a ficha técnica, a garantia nacional e as avaliações de outros produtores rurais.</p>
      </section>
      ${adsenseSlot}
      <div class="cta-row">
        <a class="btn btn-shopee" href="${esc(f.shopeeUrl)}" rel="nofollow sponsored noopener" target="_blank">Ver Ofertas na Shopee</a>
        <a class="btn btn-vitrine" href="${storefrontUrl}" rel="nofollow sponsored noopener" target="_blank">Vitrine Agro (+100 Ofertas)</a>
      </div>
    </article>
    ${productsHtml}
    <div class="sticky-mobile-cta">
      <span>${esc(config.siteName)}</span>
      <a class="btn btn-shopee" href="${esc(f.shopeeUrl)}" rel="nofollow sponsored noopener" target="_blank">Ver Ofertas Shopee →</a>
    </div>
  `;
  const qSchema = [
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [{ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } }],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: config.siteName, item: `${config.siteUrl}/` },
        { '@type': 'ListItem', position: 2, name: f.question, item: `${config.siteUrl}/${qFile}` }
      ]
    }
  ];
  fs.writeFileSync(
    path.join(outDir, qFile),
    layout(`${f.question} - ${config.siteName}`, f.answer.slice(0, 155), `/${qFile}`, qBody, `<script type="application/ld+json">${JSON.stringify(qSchema)}</script>`)
  );
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(config.siteUrl)}${u}</loc><lastmod>${esc(config.updatedAt)}</lastmod></url>`).join('\n')}
</urlset>`;

fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap);
fs.writeFileSync(
  path.join(outDir, 'robots.txt'),
  `User-agent: *\nAllow: /\nSitemap: ${config.siteUrl}/sitemap.xml\n`
);
fs.writeFileSync(
  path.join(outDir, '4f8a2c9e1b7d3a6f5e0c8d2a9b4e7f1c.txt'),
  '4f8a2c9e1b7d3a6f5e0c8d2a9b4e7f1c\n'
);
const rssItems = (config.faqs || []).map((f) => {
  const slug = f.slug || slugify(f.question);
  return `  <item>\n    <title>${esc(f.question)}</title>\n    <link>${esc(config.siteUrl)}/${slug}.html</link>\n    <guid>${esc(config.siteUrl)}/${slug}.html</guid>\n    <description>${esc((f.answer || '').slice(0, 220))}</description>\n    <pubDate>${new Date().toUTCString()}</pubDate>\n  </item>`;
}).join('\n');
fs.writeFileSync(
  path.join(outDir, 'rss.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n<channel>\n  <title>${esc(config.siteName)}</title>\n  <link>${esc(config.siteUrl)}/</link>\n  <description>${esc(config.tagline || config.siteName)}</description>\n  <language>pt-br</language>\n${rssItems}\n</channel>\n</rss>\n`
);

if (config.adsenseId) {
  const pubId = config.adsenseId.replace(/^ca-/, '');
  fs.writeFileSync(
    path.join(outDir, 'ads.txt'),
    `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`
  );
}

console.log(`Micro-site gerado com sucesso em: ${outDir}`);
