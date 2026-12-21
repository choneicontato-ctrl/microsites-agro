import fs from 'node:fs';
import path from 'node:path';

const siteConfigPath = process.argv[2];
if (!siteConfigPath) {
  console.error('Uso: node generator.mjs <caminho-do-json>');
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(siteConfigPath, 'utf-8').replace(/^\uFEFF/, ''));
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

// Contextual column headers so non-hydraulic equipment never shows "Vazão"
const allFlowText = (config.products || []).map((p) => `${p.flow || ''} ${p.name || ''}`).join(' ').toLowerCase();
const isFlowEquipment = /l\/h|l\/min|litros|vaz[aã]o|bomba|motobomba|pulverizador|bebedouro|resfriador|ordenhadeira|desnatadeira/.test(allFlowText);
const powerColLabel = /pesca|barraca|camping|anzol|carretilha|vara/i.test(allFlowText) ? 'Categoria / Material' : 'Potência / Capacidade';
const flowColLabel = isFlowEquipment ? 'Vazão / Desempenho' : 'Especificação / Recurso Técnico';

// Strict AdSense Policy Compliance: load adsbygoogle.js ONLY on rich editorial pages (NEVER on utility, legal, contact, or 404 screens, and ZERO broken slotless <ins> placeholders)
const renderAdsenseHead = (allowAds) =>
  allowAds && config.adsenseId
    ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(config.adsenseId)}" crossorigin="anonymous"></script>`
    : '';

const faqEntries = (config.faqs || []).map((f, idx) => ({
  ...f,
  idx,
  qSlug: f.slug || slugify(f.question) || `duvida-${idx + 1}`,
}));

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqEntries.map((f) => ({
    '@type': 'Question',
    name: f.question,
    acceptedAnswer: { '@type': 'Answer', text: f.answer },
  })),
};

const layout = (pageTitle, pageDesc, canonicalPath, bodyHtml, { extraHead = '', allowAds = true, noIndex = false } = {}) => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(pageTitle)}</title>
  <meta name="description" content="${esc(pageDesc)}">
  <meta name="robots" content="${noIndex ? 'noindex, follow' : 'index, follow, max-snippet:-1, max-image-preview:large'}">
  <meta name="google-site-verification" content="55kuE0sP2Dtukig7tH_zu-eEFMsD9rKQxQ2kDETUZsQ">
  <link rel="canonical" href="${esc(config.siteUrl)}${canonicalPath}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="shortcut icon" href="/favicon.svg">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(pageTitle)}">
  <meta property="og:description" content="${esc(pageDesc)}">
  <meta property="og:url" content="${esc(config.siteUrl)}${canonicalPath}">
  <meta property="og:locale" content="pt_BR">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/styles.css">
  <script type="speculationrules">{"prefetch":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}]}</script>
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PT9L85VM"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());</script>
  ${renderAdsenseHead(allowAds)}
  ${extraHead}
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-5C6RFDL28T"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-5C6RFDL28T');</script>
</head>
<body>
  <div id="ux-read-bar" aria-hidden="true"></div>
  <div class="m1-utility-bar"><div class="container m1-utility-inner"><span>📌 ${esc(config.niche)} · Guia Técnico Independente</span><a href="/sobre.html">Metodologia Editorial</a></div></div>
  <header class="site-header m1-header">
    <div class="container header-inner">
      <a href="/" class="brand">
        <span class="brand-main">${esc(config.siteName)}</span>
        <span class="brand-sub">${esc(config.tagline || config.niche)}</span>
      </a>
      <a class="btn btn-vitrine" href="${storefrontUrl}" data-track-vitrine="1" data-label="${esc(config.slug)}:header" rel="nofollow sponsored noopener" target="_blank">Vitrine Agro &amp; Pesca &rarr;</a>
    </div>
  </header>
  <nav class="m1-nav-bar" aria-label="Navegação principal">
    <div class="container m1-nav-scroll">
      <a href="/">Início</a>
      <a href="/#manual-tecnico">Manual Técnico</a>
      <a href="/#duvidas-frequentes">Dúvidas (${faqEntries.length})</a>
      <a href="/#comparativo">Comparativo</a>
      <a href="/sobre.html">Metodologia</a>
      <a href="/contato.html">Contato</a>
    </div>
  </nav>
  <div class="m1-ticker"><div class="container m1-ticker-inner"><span class="m1-pill">GUIA ATUALIZADO</span><span>${esc(config.title)} — Revisão técnica ${esc(config.updatedAt)}</span></div></div>
  <main class="container">
    <div id="uxRecentBar" class="ux-recent-bar" aria-label="Guias vistos recentemente"></div>
    ${bodyHtml}
  </main>
  <div id="ux-toast" role="status" aria-live="polite"></div>
  <button type="button" id="ux-top-btn" aria-label="Voltar ao topo" title="Voltar ao topo" onclick="window.scrollTo({top:0,behavior:'smooth'})">&uarr;</button>
  <footer class="site-footer">
    <div class="container footer-inner">
      <div>
        <strong>${esc(config.siteName)}</strong> — Manual técnico independente em <em>${esc(config.niche)}</em>.<br>
        <small>Transparência editorial: produzimos guias técnicos gratuitos para o produtor rural. Links para marketplaces oficiais podem gerar comissão de afiliado sem custo adicional ao comprador.</small>
      </div>
      <div class="footer-links">
        <a href="/">Início</a>
        <a href="/sobre.html">Sobre &amp; Metodologia</a>
        <a href="/privacidade.html">Política de Privacidade (LGPD)</a>
        <a href="/termos.html">Termos de Uso</a>
        <a href="/contato.html">Contato</a>
      </div>
    </div>
  </footer>
  <div id="lgpd-banner" class="lgpd-banner" style="display:none;">
    <span>Utilizamos cookies analíticos e de publicidade (Google AdSense / GA4) conforme a LGPD para financiar nosso conteúdo técnico gratuito. <a href="/privacidade.html">Política de Privacidade</a>.</span>
    <button type="button" onclick="localStorage.setItem('lgpd_ok','1');document.getElementById('lgpd-banner').style.display='none';">Entendi e Aceitar</button>
  </div>
  <script>
    if(!localStorage.getItem('lgpd_ok')){document.getElementById('lgpd-banner').style.display='flex';}
    (function(){
      var toastEl=document.getElementById('ux-toast'),toastT=null;
      function showToast(m){
        if(!toastEl)return;
        toastEl.textContent=m;toastEl.classList.add('is-open');
        clearTimeout(toastT);toastT=setTimeout(function(){toastEl.classList.remove('is-open');},2400);
      }
      document.addEventListener('click',function(e){
        var v=e.target&&e.target.closest?e.target.closest('a[data-track-vitrine]'):null;
        if(v&&typeof gtag==='function'){gtag('event','click_vitrine_shopee',{event_label:v.getAttribute('data-label')||'${esc(config.slug)}'});}
        var cp=e.target&&e.target.closest?e.target.closest('[data-copy-url]'):null;
        if(cp){
          e.preventDefault();
          var u=cp.getAttribute('data-copy-url')||window.location.href;
          if(navigator.clipboard&&navigator.clipboard.writeText){
            navigator.clipboard.writeText(u).then(function(){showToast('🔗 Link do guia copiado!');});
          } else { showToast('🔗 Link: '+u); }
        }
      });

      var rb=document.getElementById('ux-read-bar'),tb=document.getElementById('ux-top-btn'),tk=false;
      function onScroll(){
        var sy=window.scrollY||window.pageYOffset||0;
        var mx=Math.max(1,(document.documentElement.scrollHeight||1)-window.innerHeight);
        if(rb) rb.style.transform='scaleX('+Math.min(1,Math.max(0,sy/mx)).toFixed(4)+')';
        if(tb){if(sy>460)tb.classList.add('is-visible');else tb.classList.remove('is-visible');}
        tk=false;
      }
      window.addEventListener('scroll',function(){if(!tk){tk=true;window.requestAnimationFrame(onScroll);}},{passive:true});

      var pf={};
      function pre(a){
        if(!a||!a.href||a.origin!==window.location.origin||a.pathname===window.location.pathname||pf[a.href])return;
        pf[a.href]=1;var l=document.createElement('link');l.rel='prefetch';l.href=a.href;document.head.appendChild(l);
      }
      document.addEventListener('pointerenter',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href^="/"]'):null;if(a)pre(a);},true);
      document.addEventListener('touchstart',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href^="/"]'):null;if(a)pre(a);},{passive:true});

      try{
        var rk='agro_recent_${esc(config.slug)}',cp=window.location.pathname,ls=JSON.parse(localStorage.getItem(rk)||'[]');
        var h1=document.querySelector('article h1');
        if(cp!=='/'&&cp.length>1&&h1){
          var tt=h1.textContent.trim();
          ls=ls.filter(function(x){return x.p!==cp;});
          ls.unshift({p:cp,t:tt});
          if(ls.length>4)ls=ls.slice(0,4);
          localStorage.setItem(rk,JSON.stringify(ls));
        }
        var sh=ls.filter(function(x){return x.p!==cp;}).slice(0,3),bar=document.getElementById('uxRecentBar');
        if(bar&&sh.length){
          bar.innerHTML='<span class="ux-recent-label">🕘 Vistos por você:</span>'+sh.map(function(x){
            return '<a class="ux-recent-chip" href="'+x.p+'">'+String(x.t||'').replace(/[<>&"]/g,'')+'</a>';
          }).join('');
          bar.classList.add('is-ready');
        }
      }catch(_e){}

      var fqInput=document.getElementById('faqFilterInput');
      if(fqInput){
        fqInput.addEventListener('input',function(){
          var q=String(fqInput.value||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().trim();
          document.querySelectorAll('.faq-card').forEach(function(c){
            var txt=String(c.textContent||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();
            c.style.display=(!q||txt.indexOf(q)!==-1)?'':'none';
          });
        });
      }
    })();
  </script>
</body>
</html>`;

const weekSeed = Math.floor(Date.now() / (7 * 86400000));
const rawProducts = config.products || [];
const rotOffset = rawProducts.length ? (weekSeed + slugHash) % rawProducts.length : 0;
const rotatedProducts = rawProducts.slice(rotOffset).concat(rawProducts.slice(0, rotOffset));

const productsHtml = rotatedProducts.length
  ? `<section class="card-section" aria-labelledby="comparativo">
      <h2 id="comparativo">Comparativo Técnico de Modelos e Configurações (${esc(config.niche)})</h2>
      <p class="section-intro">Compare abaixo as especificações técnicas principais, aplicações recomendadas na propriedade rural e links diretos para verificação de disponibilidade e ficha do fabricante:</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Configuração / Modelo</th>
              <th>Aplicação Recomendada no Campo</th>
              <th>${esc(powerColLabel)}</th>
              <th>${esc(flowColLabel)}</th>
              <th>Consulta Oficial</th>
            </tr>
          </thead>
          <tbody>
            ${rotatedProducts
              .map(
                (p) => `<tr>
              <td>
                ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" class="prod-thumb" loading="lazy" decoding="async">` : ''}
                <strong>${esc(p.name)}</strong>
              </td>
              <td>${esc(p.bestFor)}</td>
              <td>${esc(p.power)}</td>
              <td>${esc(p.flow)}</td>
              <td class="cta-cell">
                <a class="btn btn-shopee" href="${esc(p.shopeeUrl)}" rel="nofollow sponsored noopener" target="_blank">Ver na Shopee</a>
                <a class="btn btn-vitrine" href="${storefrontUrl}" data-track-vitrine="1" data-label="${esc(config.slug)}:table" rel="nofollow sponsored noopener" target="_blank">Vitrine Agro</a>
              </td>
            </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>`
  : '';

const productSummaryParagraph = (config.products || [])
  .map((p) => `<li><strong>${esc(p.name)}:</strong> dimensionado para <em>${esc(p.bestFor)}</em>, operando na faixa de <strong>${esc(p.power)}</strong> com <strong>${esc(p.flow)}</strong>.</li>`)
  .join('');

const technicalManualSection = `
  <section class="card-section" id="manual-tecnico" aria-labelledby="titulo-manual">
    <h2 id="titulo-manual">Manual Técnico de Dimensionamento, Segurança e Manutenção (${esc(config.siteName)})</h2>
    <p>Adquirir equipamentos do segmento de <strong>${esc(config.niche)}</strong> para uso em fazendas, sítios ou chácaras exige atenção às condições reais do ambiente rural brasileiro: variações de tensão elétrica em fins de rede monofásica, poeira intensa na seca, umidade elevada na safra, topografia acidentada e distância de assistências técnicas autorizadas.</p>
    <h3>1. Como Dimensionar Corretamente Sem Subdimensionar</h3>
    <p>O erro mais caro no campo é escolher um modelo apenas pelo menor valor inicial e operá-lo permanentemente em regime de sobrecarga (100% da capacidade). Sempre aplique uma margem técnica de segurança de <strong>20% a 35%</strong> acima da demanda diária da propriedade. Confira como cada linha analisada neste guia atende diferentes perfis de trabalho:</p>
    <ul>
      ${productSummaryParagraph}
    </ul>
    <h3>2. Peças de Reposição, Assistência e Garantia Nacional</h3>
    <p>Antes de finalizar qualquer compra online, verifique se o equipamento utiliza componentes padronizados de mercado (como rolamentos comerciais, retentores, velas, filtros, conectores ou placas universais). Equipamentos com ampla oferta de kits de manutenção preventiva garantem anos de serviço contínuo na roça sem depender de peças proprietárias importadas sob encomenda.</p>
    <h3>3. Segurança Operacional no Trabalho Rural (Boas Práticas NR-31)</h3>
    <p>Siga rigorosamente o manual técnico do fabricante antes da primeira partida ou energização. Utilize sempre os Equipamentos de Proteção Individual (EPIs) compatíveis com a atividade — incluindo proteção ocular/facial, auricular, luvas, calçado de segurança fechado e aterramento elétrico adequado em sistemas fixos — e mantenha crianças e animais afastados da zona de operação.</p>
  </section>
`;

const faqsHtml = faqEntries
  .map((f) => `
    <article class="faq-card" id="duvida-${f.idx + 1}">
      <div class="ux-trust-row">
        <span class="ux-badge-ok">Guia Técnico #${f.idx + 1}</span>
        <span class="ux-badge-time">⏱️ Leitura completa disponível</span>
      </div>
      <h3><a href="/${f.qSlug}.html" class="faq-title-link">${f.idx + 1}. ${esc(f.question)}</a></h3>
      <p>${esc(f.answer)}</p>
      ${f.tip ? `<p class="tip"><strong>💡 Recomendação prática de campo:</strong> ${esc(f.tip)}</p>` : ''}
      <div class="cta-row">
        <a class="btn btn-read" href="/${f.qSlug}.html">Ler análise técnica detalhada &rarr;</a>
      </div>
    </article>`)
  .join('\n');

const itemListSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: config.title,
  itemListElement: faqEntries.map((f) => ({
    '@type': 'ListItem',
    position: f.idx + 1,
    name: f.question,
    url: `${config.siteUrl}/${f.qSlug}.html`,
  })),
};

const indexBody = `
  <div class="ux-quick-jumps" aria-label="Atalhos deste manual">
    <a class="ux-jump-pill" href="#manual-tecnico">📘 Manual de Dimensionamento</a>
    <a class="ux-jump-pill" href="#duvidas-frequentes">❓ ${faqEntries.length} Dúvidas Técnicas Respondidas</a>
    <a class="ux-jump-pill" href="#comparativo">📊 Tabela Comparativa</a>
    <a class="ux-jump-pill" href="#checklist-compra">✅ Checklist de Inspeção</a>
  </div>

  <section class="hero">
    <div class="ux-trust-row" style="margin-bottom:10px;">
      <span class="ux-badge-ok">✅ Conteúdo Técnico Independente • ${esc(config.niche)}</span>
      <span class="ux-badge-time">Atualizado em ${esc(config.updatedAt)} • ${esc(config.author)}</span>
    </div>
    <h1>${esc(config.hero.headline)}</h1>
    <p class="lead">${esc(config.hero.subheadline)}</p>
  </section>

  ${technicalManualSection}

  <section class="faq-list" aria-labelledby="duvidas-frequentes">
    <div class="faq-header-row">
      <h2 id="duvidas-frequentes" style="margin:0;">Perguntas e Respostas Técnicas de Campo (${faqEntries.length} Guias)</h2>
      <input type="search" id="faqFilterInput" class="faq-search-input" placeholder="Filtrar dúvida técnica (ex: manutenção, potência, instalação)...">
    </div>
    ${faqsHtml}
  </section>

  ${productsHtml}

  <section class="card-section" id="checklist-compra" aria-labelledby="titulo-checklist">
    <h2 id="titulo-checklist">Checklist Técnico Antes de Receber e Instalar na Propriedade</h2>
    <ul>
      <li><strong>Compatibilidade energética e mecânica:</strong> Confirme tensão nominal (127V, 220V, 12V/24V CC) ou especificação de combustível/lubrificante exigida no manual em português.</li>
      <li><strong>Inspeção de entrega e Nota Fiscal:</strong> Confira todos os acessórios que acompanham a embalagem original (gabaritos, conexões, chaves de manutenção, manual e termo de garantia nacional).</li>
      <li><strong>Teste inicial sem carga pesada:</strong> Realize o primeiro acionamento ou amaciamento conforme orientação do fabricante, verificando ausência de vazamentos, aquecimento anormal ou vibração excessiva.</li>
      <li><strong>Logística rural:</strong> Verifique prazos e condições de entrega para sua cidade ou ponto de retirada antes de concluir o pedido no marketplace oficial.</li>
    </ul>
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
  --border: #dce4dd;
  --ease-out-snappy: cubic-bezier(0.165, 0.84, 0.44, 1);
}
@view-transition { navigation: auto; }
html { scroll-behavior: smooth; }
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: 'Inter', system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.72;
  -webkit-font-smoothing: antialiased;
}
#ux-read-bar {
  position: fixed; top: 0; left: 0; width: 100%; height: 3px;
  background: linear-gradient(90deg, var(--primary) 0%, #22c55e 60%, #f59e0b 100%);
  transform-origin: 0 50%; transform: scaleX(0); will-change: transform;
  z-index: 9999; pointer-events: none;
}
.container { max-width: 1020px; margin: 0 auto; padding: 0 20px; }
.site-header { background: var(--header-bg); border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 50; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
.header-inner { display: flex; justify-content: space-between; align-items: center; padding: 15px 20px; gap: 12px; flex-wrap: wrap; }
.brand { font-weight: 800; font-size: 1.18rem; letter-spacing: -0.02em; color: var(--header-text); text-decoration: none; }
.nav { display: flex; gap: 16px; flex-wrap: wrap; }
.nav a { color: var(--header-text); text-decoration: none; font-weight: 600; font-size: 0.9rem; opacity: 0.92; transition: opacity .18s var(--ease-out-snappy); }
.nav a:hover { opacity: 1; text-decoration: underline; }
.hero { background: var(--surface); border: 1px solid var(--border); border-top: 5px solid var(--primary); border-radius: 14px; padding: 32px 28px; margin: 18px 0 24px; box-shadow: 0 4px 20px rgba(0,0,0,0.04); }
h1 { font-size: clamp(1.65rem, 3.1vw, 2.3rem); font-weight: 800; letter-spacing: -0.025em; line-height: 1.22; margin: 0 0 12px; }
h2 { font-size: 1.32rem; font-weight: 700; letter-spacing: -0.015em; margin-top: 0; }
h3 { font-size: 1.08rem; font-weight: 700; margin: 18px 0 8px; }
.lead { font-size: 1.08rem; color: var(--muted); margin: 0; max-width: 74ch; }
.section-intro { color: var(--muted); font-size: 0.95rem; margin: -4px 0 14px; }
.meta { font-size: 0.88rem; color: var(--muted); margin: 0; }
.card-section, .faq-card, .page-card {
  background: var(--surface); border: 1px solid var(--border); border-radius: 14px;
  padding: 26px; margin-bottom: 22px; box-shadow: 0 2px 10px rgba(0,0,0,0.03);
  transition: transform .2s var(--ease-out-snappy), box-shadow .2s var(--ease-out-snappy);
}
.faq-card:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,0.06); }
.faq-header-row { display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 16px; }
.faq-search-input { min-width: 270px; flex: 0 1 340px; padding: 10px 14px; border-radius: 9px; border: 1px solid var(--border); font-size: 0.9rem; font-family: inherit; background: var(--surface); }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.93rem; }
th, td { text-align: left; padding: 12px 10px; border-bottom: 1px solid var(--border); vertical-align: middle; }
.prod-thumb { width: 64px; height: 64px; object-fit: cover; border-radius: 8px; display: block; margin-bottom: 6px; border: 1px solid var(--border); }
th { background: #f1f5f2; font-weight: 700; }
.cta-cell, .cta-row { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
.btn {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 9px 15px; border-radius: 8px; font-weight: 700; font-size: 0.88rem;
  text-decoration: none; color: #fff; border: 0; cursor: pointer;
  transition: transform .18s var(--ease-out-snappy), opacity .18s var(--ease-out-snappy);
}
.btn:hover { opacity: 0.93; transform: translateY(-1px); }
.btn:active, .ux-jump-pill:active { transform: scale(0.98) !important; }
.btn-shopee { background: var(--shopee); }
.btn-vitrine { background: #1f6f3f; }
.btn-read { background: var(--primary); }
.btn-ghost { background: #f1f5f2; color: var(--text); border: 1px solid var(--border); }
.tip { background: #f1f8f3; border-left: 4px solid var(--primary); padding: 12px 16px; border-radius: 6px; margin: 14px 0; }
.related-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; margin-top: 12px; }
.related-link { display: block; padding: 13px 15px; background: #f8faf8; border: 1px solid var(--border); border-radius: 9px; color: var(--primary-dark); font-weight: 600; font-size: 0.92rem; text-decoration: none; transition: transform .18s var(--ease-out-snappy), border-color .18s var(--ease-out-snappy); }
.related-link:hover { border-color: var(--primary); transform: translateY(-2px); background: #eef6f0; }
.faq-title-link { color: inherit; text-decoration: none; }
.faq-title-link:hover { color: var(--primary); text-decoration: underline; }
.ux-quick-jumps { display: flex; align-items: center; gap: 8px; overflow-x: auto; scrollbar-width: none; padding: 14px 0 0; }
.ux-quick-jumps::-webkit-scrollbar { display: none; }
.ux-jump-pill { display: inline-flex; align-items: center; gap: 5px; padding: 6px 13px; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); color: var(--primary-dark); font-size: 0.8rem; font-weight: 700; text-decoration: none; white-space: nowrap; transition: transform .18s var(--ease-out-snappy), border-color .18s var(--ease-out-snappy); }
.ux-jump-pill:hover { border-color: var(--primary); transform: translateY(-1px); }
.ux-trust-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ux-badge-ok { display: inline-block; padding: 3px 10px; border-radius: 999px; background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; font-size: 0.75rem; font-weight: 700; }
.ux-badge-time { display: inline-block; padding: 3px 10px; border-radius: 999px; background: #f8fafc; border: 1px solid #e2e8f0; color: #475569; font-size: 0.75rem; font-weight: 600; }
.ux-recent-bar { display: none; align-items: center; gap: 8px; flex-wrap: wrap; margin: 14px 0 0; padding: 8px 12px; background: var(--surface); border: 1px solid var(--border); border-left: 4px solid var(--primary); border-radius: 8px; font-size: 0.8rem; }
.ux-recent-bar.is-ready { display: flex; }
.ux-recent-label { font-weight: 800; color: var(--primary-dark); white-space: nowrap; }
.ux-recent-chip { display: inline-block; max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 3px 10px; background: #f8fafc; border: 1px solid var(--border); border-radius: 999px; color: var(--text); font-weight: 600; text-decoration: none; }
.ux-next-box { margin: 20px 0; padding: 15px 18px; background: #f4f8f4; border: 1px solid var(--border); border-left: 5px solid var(--primary); border-radius: 10px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
#ux-toast { position: fixed; left: 50%; bottom: 24px; transform: translate(-50%, 14px) scale(0.96); opacity: 0; pointer-events: none; background: #1c2419; color: #fef08a; border: 1px solid var(--primary); padding: 9px 16px; border-radius: 999px; font-size: 0.84rem; font-weight: 700; box-shadow: 0 10px 25px rgba(0,0,0,0.22); z-index: 9999; transition: transform .22s var(--ease-out-snappy), opacity .22s var(--ease-out-snappy); }
#ux-toast.is-open { opacity: 1; transform: translate(-50%, 0) scale(1); }
#ux-top-btn { position: fixed; right: 16px; bottom: 72px; width: 40px; height: 40px; border-radius: 999px; border: 2px solid #fff; background: var(--primary); color: #fff; font-size: 1.05rem; font-weight: 800; cursor: pointer; box-shadow: 0 6px 16px rgba(0,0,0,0.2); opacity: 0; transform: translateY(10px); pointer-events: none; z-index: 990; transition: transform .2s var(--ease-out-snappy), opacity .2s var(--ease-out-snappy); }
#ux-top-btn.is-visible { opacity: 1; transform: translateY(0); pointer-events: auto; }
.lgpd-banner { position: fixed; bottom: 0; left: 0; right: 0; background: #1b241d; color: #fff; padding: 12px 20px; display: flex; justify-content: space-between; align-items: center; gap: 12px; z-index: 999; font-size: 0.88rem; }
.lgpd-banner a { color: #8be0a4; }
.lgpd-banner button { background: var(--primary); color: #fff; border: 0; padding: 8px 14px; border-radius: 6px; font-weight: 700; cursor: pointer; white-space: nowrap; }
.site-footer { border-top: 4px solid var(--primary); background: var(--header-bg); margin-top: 40px; padding: 26px 0; font-size: 0.88rem; color: #e2e8f0; }
.footer-inner { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
.footer-links { display: flex; gap: 14px; flex-wrap: wrap; align-items: center; }
.footer-links a { color: var(--header-text); text-decoration: none; font-weight: 700; }
.footer-links a:hover { text-decoration: underline; }
.m1-utility-bar { background: #fff; border-bottom: 1px solid var(--border); font-size: 0.75rem; padding: 5px 0; color: var(--muted); }
.m1-utility-inner { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
.m1-utility-inner a { color: var(--primary-dark); font-weight: 800; text-decoration: none; }
.m1-header { background: linear-gradient(180deg, var(--primary), var(--header-bg)); color: #fff; border-bottom: 3px solid var(--header-text); padding: 14px 0; }
.m1-header .header-inner { display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; }
.m1-header .brand { display: flex; flex-direction: column; gap: 2px; text-decoration: none; color: #fff; }
.m1-header .brand-main { font-size: 1.42rem; font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; }
.m1-header .brand-sub { font-size: 0.82rem; color: var(--header-text); font-weight: 600; }
.m1-nav-bar { background: var(--header-bg); position: sticky; top: 0; z-index: 60; box-shadow: 0 2px 6px rgba(0,0,0,0.16); }
.m1-nav-scroll { display: flex; align-items: center; overflow-x: auto; gap: 4px; height: 40px; }
.m1-nav-scroll a { color: #fff; text-decoration: none; font-weight: 700; font-size: 0.76rem; padding: 0 12px; height: 100%; display: inline-flex; align-items: center; white-space: nowrap; text-transform: uppercase; letter-spacing: 0.02em; }
.m1-nav-scroll a:hover { color: var(--header-text); }
.m1-ticker { background: #f4f6f8; border-bottom: 1px solid var(--border); padding: 6px 0; font-size: 0.79rem; }
.m1-ticker-inner { display: flex; align-items: center; gap: 10px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.m1-pill { background: var(--primary); color: #fff; font-weight: 800; font-size: 0.68rem; padding: 3px 9px; border-radius: 3px; flex-shrink: 0; }
.card-section h2, .faq-card h2, .page-card h2 { border-left: 5px solid var(--primary); padding-left: 10px; }
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
`;

fs.writeFileSync(path.join(outDir, 'styles.css'), stylesCss);
fs.writeFileSync(
  path.join(outDir, 'index.html'),
  layout(config.title, config.description, '/', indexBody, {
    extraHead: `<script type="application/ld+json">${JSON.stringify(faqSchema)}</script><script type="application/ld+json">${JSON.stringify(itemListSchema)}</script>`,
    allowAds: true,
  })
);

// Institutional & Legal Pages — Rich E-E-A-T & LGPD compliance, and STRICTLY allowAds: false (zero ads on non-editorial utility screens)
const staticPages = [
  {
    file: 'sobre.html',
    title: `Sobre e Metodologia Editorial - ${config.siteName}`,
    desc: `Conheça a metodologia técnica, critérios de avaliação e política de transparência editorial do ${config.siteName}.`,
    body: `<article class="page-card">
      <h1>Sobre o ${esc(config.siteName)} e Nossa Metodologia Técnica</h1>
      <p>O <strong>${esc(config.siteName)}</strong> é uma publicação técnica independente voltada a produtores rurais, sitiantes, chacareiros e profissionais do campo que buscam informações práticas sobre <strong>${esc(config.niche)}</strong> antes de dimensionar, adquirir ou realizar manutenção em seus equipamentos.</p>
      <h2>Como Elaboramos e Revisamos Nossos Guias</h2>
      <ul>
        <li><strong>Levantamento de Dúvidas Reais do Campo:</strong> Mapeamos as principais dificuldades enfrentadas na instalação, operação diária, consumo, peças de reposição e durabilidade em propriedades rurais brasileiras.</li>
        <li><strong>Conferência de Especificações Técnicas:</strong> Analisamos manuais públicos de fabricantes, faixas de potência, tensão elétrica, capacidade operacional e requisitos de segurança rural (NR-31).</li>
        <li><strong>Zero Promessas Irreais ou Preços Inventados:</strong> Não fabricamos notas de avaliação nem divulgamos preços estáticos que ficam desatualizados; orientamos sempre a verificação direta na página oficial de venda.</li>
      </ul>
      <h2>Transparência Comercial e Links de Afiliados</h2>
      <p>Todo o acervo técnico do ${esc(config.siteName)} tem acesso 100% gratuito. Para manter a infraestrutura e a atualização contínua dos artigos, participamos de programas oficiais de publicidade (como Google AdSense) e programas de afiliados (como Shopee e Mercado Livre). Quando um leitor decide consultar um equipamento através de links sinalizados com <code>rel="sponsored"</code>, podemos receber uma comissão sem qualquer acréscimo no valor pago pelo comprador.</p>
      <p>Responsável editorial: <strong>${esc(config.author)}</strong> • Contato direto: <strong>${esc(config.email)}</strong>.</p>
    </article>`,
  },
  {
    file: 'privacidade.html',
    title: `Política de Privacidade e LGPD - ${config.siteName}`,
    desc: `Política de Privacidade, proteção de dados (LGPD) e uso de cookies do ${config.siteName}.`,
    body: `<article class="page-card">
      <h1>Política de Privacidade e Proteção de Dados (LGPD)</h1>
      <p>O <strong>${esc(config.siteName)}</strong> (<code>${esc(config.siteUrl)}</code>) respeita integralmente a privacidade de seus leitores e atua em conformidade com a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD).</p>
      <h2>1. Coleta de Dados e Navegação</h2>
      <p>Não exigimos cadastro, login, CPF ou dados bancários para leitura de nenhum guia técnico deste portal. Coletamos apenas dados estatísticos agregados e anonimizados de navegação (páginas visitadas, tipo de dispositivo e tempo de leitura) por meio do Google Analytics 4 para aprimorar a qualidade técnica do conteúdo.</p>
      <h2>2. Cookies de Publicidade e Google AdSense</h2>
      <p>Nas páginas editoriais deste site, fornecedores terceiros, incluindo o <strong>Google</strong>, utilizam cookies (como o cookie DoubleClick DART) para veicular anúncios com base em visitas anteriores do usuário a este ou a outros sites na internet. Os usuários podem desativar a publicidade personalizada a qualquer momento acessando as <a href="https://adssettings.google.com/" target="_blank" rel="noopener nofollow">Configurações de Anúncios do Google</a> ou gerenciando permissões diretamente no navegador.</p>
      <h2>3. Links Externos</h2>
      <p>Nossos comparativos contêm links para plataformas externas independentes (como Shopee e Mercado Livre), que possuem políticas próprias de privacidade e segurança de checkout.</p>
      <h2>4. Direitos do Titular e Contato</h2>
      <p>Para esclarecimentos sobre privacidade ou solicitações previstas na LGPD, entre em contato pelo e-mail: <strong>${esc(config.email)}</strong>.</p>
    </article>`,
  },
  {
    file: 'termos.html',
    title: `Termos de Uso e Isenção Técnica - ${config.siteName}`,
    desc: `Termos de uso, boas práticas de segurança rural e condições gerais do ${config.siteName}.`,
    body: `<article class="page-card">
      <h1>Termos de Uso e Responsabilidade Técnica</h1>
      <p>Ao acessar e consultar os manuais e artigos do <strong>${esc(config.siteName)}</strong>, o leitor concorda com os termos descritos abaixo:</p>
      <h2>1. Finalidade Informativa e Educacional</h2>
      <p>Todo o conteúdo publicado possui finalidade exclusivamente educativa e informativa para auxiliar no entendimento técnico de equipamentos do segmento de <strong>${esc(config.niche)}</strong>. As orientações gerais não substituem a leitura integral do manual original do fabricante nem o laudo de engenheiro agrônomo, eletricista ou mecânico qualificado.</p>
      <h2>2. Segurança na Instalação e Operação</h2>
      <p>Instalações elétricas, hidráulicas, fotovoltaicas e operações com máquinas motorizadas exigem o uso rigoroso de Equipamentos de Proteção Individual (EPIs) conforme a Norma Regulamentadora NR-31. O portal não realiza vendas diretas, cobranças ou entregas físicas.</p>
      <h2>3. Verificação em Marketplaces Oficiais</h2>
      <p>Especificações de lote, disponibilidade de estoque, frete rural, emissão de Nota Fiscal e prazos de garantia devem ser sempre conferidos diretamente com o vendedor oficial antes da conclusão de qualquer pedido externo.</p>
    </article>`,
  },
  {
    file: 'contato.html',
    title: `Contato Editorial - ${config.siteName}`,
    desc: `Canal de contato para dúvidas técnicas, sugestões de pauta e correções no ${config.siteName}.`,
    body: `<article class="page-card">
      <h1>Contato com a Equipe Editorial</h1>
      <p>Tem alguma dúvida técnica sobre <strong>${esc(config.niche)}</strong> que ainda não respondemos, encontrou alguma especificação que merece atualização ou deseja sugerir um equipamento rural para análise?</p>
      <h2>Canal Direto de Atendimento</h2>
      <ul>
        <li><strong>E-mail da Redação Técnica:</strong> <a href="mailto:${esc(config.email)}">${esc(config.email)}</a></li>
        <li><strong>Equipe Responsável:</strong> ${esc(config.author)}</li>
        <li><strong>Prazo Médio de Resposta:</strong> até 2 dias úteis.</li>
      </ul>
      <p>Ao enviar sua dúvida técnica, informe se possível o porte da propriedade (chácara, sítio ou fazenda), a tensão elétrica local (127V, 220V ou sistema solar 12V/24V) e o tipo de aplicação desejada para que possamos elaborar guias cada vez mais precisos para a comunidade rural.</p>
    </article>`,
  },
];

for (const p of staticPages) {
  fs.writeFileSync(path.join(outDir, p.file), layout(p.title, p.desc, `/${p.file}`, p.body, { allowAds: false }));
}

// Custom 404 page WITHOUT AdSense (guarantees Mediapartners-Google never sees ads on an error/empty screen!)
fs.writeFileSync(
  path.join(outDir, '404.html'),
  layout(
    `Página Não Encontrada - ${config.siteName}`,
    `Volte ao guia técnico principal de ${config.siteName}.`,
    '/404.html',
    `<section class="page-card"><h1>Página não encontrada</h1><p>O endereço acessado mudou ou não existe. Acesse abaixo os guias técnicos completos disponíveis em <strong>${esc(config.siteName)}</strong>:</p><p><a class="btn btn-read" href="/">Ir para o Guia Técnico Principal &rarr;</a></p></section>`,
    { allowAds: false, noIndex: true }
  )
);

const urls = ['/', '/sobre.html', '/privacidade.html', '/termos.html', '/contato.html'];

for (let i = 0; i < faqEntries.length; i++) {
  const f = faqEntries[i];
  const nextFaq = faqEntries[(i + 1) % faqEntries.length];
  const otherFaqs = faqEntries.filter((x) => x.qSlug !== f.qSlug).slice(0, 4);
  const qFile = `${f.qSlug}.html`;
  urls.push(`/${qFile}`);
  const fullUrl = `${config.siteUrl}/${qFile}`;
  const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${f.question} — Guia técnico completo: ${fullUrl}`)}`;
  const p0 = config.products?.[i % Math.max(1, config.products?.length || 1)] || null;

  const deepContextHtml = p0
    ? `<section style="margin-top:22px;">
        <h2>Como Avaliar Esse Ponto na Prática em ${esc(config.niche)}</h2>
        <p>Na rotina real de sítios, fazendas e propriedades rurais, essa dúvida impacta diretamente o rendimento diário e a durabilidade do equipamento. Ao comparar opções como <strong>${esc(p0.name)}</strong> (indicado para <em>${esc(p0.bestFor)}</em>), observe com atenção a faixa de <strong>${esc(p0.power)}</strong> e o conjunto <strong>${esc(p0.flow)}</strong> informados pelo fabricante.</p>
        <h3>Passo a Passo de Conferência na Propriedade</h3>
        <ol>
          <li><strong>Levante a condição real de uso:</strong> meça a área, distância, tempo diário de trabalho contínuo e fonte de energia ou combustível disponível no local antes de escolher o porte da máquina.</li>
          <li><strong>Verifique a folga operacional:</strong> evite trabalhar no limite máximo nominal; manter margem técnica reduz aquecimento, desgaste prematuro de vedação/rolamentos e consumo excessivo.</li>
          <li><strong>Consulte o manual e peças de desgaste:</strong> confirme o intervalo correto de limpeza, lubrificação ou reaperto preventivo e mantenha consumíveis básicos de reserva na fazenda para não parar o serviço.</li>
        </ol>
      </section>`
    : '';

  const wordEstimate = `${f.question} ${f.answer} ${f.tip || ''} ${p0 ? `${p0.name} ${p0.bestFor}` : ''}`.split(/\s+/).length + 185;
  const readMins = Math.max(2, Math.round(wordEstimate / 180));

  const qBody = `
    <nav class="meta" style="margin-top:18px;"><a href="/" style="color:var(--primary-dark);font-weight:700;text-decoration:none;">Início (${esc(config.siteName)})</a> &rsaquo; <span>Guia Técnico #${i + 1}</span></nav>
    <article class="page-card" style="margin-top:12px;">
      <div class="ux-trust-row" style="margin-bottom:10px;">
        <span class="ux-badge-ok">✅ Revisão Técnica • ${esc(config.niche)}</span>
        <span class="ux-badge-time">⏱️ Leitura: ${readMins} min</span>
        <span class="ux-badge-time">Atualizado em ${esc(config.updatedAt)}</span>
      </div>
      <h1>${esc(f.question)}</h1>
      <p class="meta">Por <strong>${esc(config.author)}</strong></p>

      <div class="cta-row" style="margin:12px 0 18px;">
        <a class="btn" style="background:#16a34a;" href="${waUrl}" target="_blank" rel="noopener">📲 Enviar Guia no WhatsApp</a>
        <button type="button" class="btn btn-ghost" data-copy-url="${esc(fullUrl)}">🔗 Copiar Link</button>
      </div>

      <h2>Resposta Técnica Direta</h2>
      <p>${esc(f.answer)}</p>
      ${f.tip ? `<p class="tip"><strong>💡 Dica prática de campo:</strong> ${esc(f.tip)}</p>` : ''}

      ${deepContextHtml}

      ${nextFaq && nextFaq.qSlug !== f.qSlug ? `
      <div class="ux-next-box">
        <div>
          <small style="display:block;font-weight:800;color:var(--muted);text-transform:uppercase;font-size:.73rem;">👉 Próxima Leitura Técnica Recomendada</small>
          <a href="/${nextFaq.qSlug}.html" style="color:var(--primary-dark);font-weight:800;text-decoration:none;font-size:1rem;">${esc(nextFaq.question)} &rarr;</a>
        </div>
      </div>` : ''}

      <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);">
        <p style="font-size:.88rem;color:var(--muted);margin:0 0 10px;">Deseja conferir especificações de fábrica, avaliações de outros produtores rurais e disponibilidade de entrega para sua região?</p>
        <div class="cta-row">
          <a class="btn btn-shopee" href="${esc(f.shopeeUrl)}" rel="nofollow sponsored noopener" target="_blank">Consultar Modelos na Shopee &rarr;</a>
          <a class="btn btn-vitrine" href="${storefrontUrl}" data-track-vitrine="1" data-label="${esc(config.slug)}:${esc(f.qSlug)}" rel="nofollow sponsored noopener" target="_blank">Vitrine Agro &amp; Pesca (+150 Itens)</a>
        </div>
      </div>
    </article>

    ${otherFaqs.length ? `
    <section class="card-section" aria-labelledby="outros-guias">
      <h2 id="outros-guias">Outras Dúvidas Técnicas sobre ${esc(config.siteName)}</h2>
      <div class="related-grid">
        ${otherFaqs.map((o) => `<a class="related-link" href="/${o.qSlug}.html">${esc(o.question)} &rarr;</a>`).join('')}
      </div>
    </section>` : ''}

    ${productsHtml}
  `;

  const qSchema = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: f.question,
      description: f.answer.slice(0, 160),
      datePublished: config.updatedAt,
      dateModified: config.updatedAt,
      author: { '@type': 'Organization', name: config.author },
      publisher: { '@type': 'Organization', name: config.siteName },
      mainEntityOfPage: fullUrl,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: config.siteName, item: `${config.siteUrl}/` },
        { '@type': 'ListItem', position: 2, name: f.question, item: fullUrl },
      ],
    },
  ];

  fs.writeFileSync(
    path.join(outDir, qFile),
    layout(`${f.question} - ${config.siteName}`, f.answer.slice(0, 155), `/${qFile}`, qBody, {
      extraHead: `<script type="application/ld+json">${JSON.stringify(qSchema)}</script>`,
      allowAds: true,
    })
  );
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(config.siteUrl)}${u}</loc><lastmod>${esc(config.updatedAt)}</lastmod></url>`).join('\n')}
</urlset>\n`;

fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(outDir, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
{ const _nc=[['#39FF14','#00F5FF'],['#00F5FF','#FF10F0'],['#FF10F0','#FFE600'],['#FFE600','#39FF14'],['#FF5E00','#FFE600'],['#00FF9D','#00F5FF']][Math.abs(slugHash)%6]; const _lb=((config.siteName||'AG').replace(/[^A-Za-z]/g,'').slice(0,2).toUpperCase()||'AG'); fs.writeFileSync(path.join(outDir,'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${_nc[0]}"/><stop offset="100%" stop-color="${_nc[1]}"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="#09090B"/><rect x="3" y="3" width="58" height="58" rx="11" fill="none" stroke="url(#g)" stroke-width="4"/><text x="32" y="42" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="28" fill="url(#g)">${_lb}</text></svg>\n`); }
fs.writeFileSync(path.join(outDir, '4f8a2c9e1b7d3a6f5e0c8d2a9b4e7f1c.txt'), '4f8a2c9e1b7d3a6f5e0c8d2a9b4e7f1c\n');

const rssItems = faqEntries
  .map(
    (f) =>
      `  <item>\n    <title>${esc(f.question)}</title>\n    <link>${esc(config.siteUrl)}/${f.qSlug}.html</link>\n    <guid>${esc(config.siteUrl)}/${f.qSlug}.html</guid>\n    <description>${esc((f.answer || '').slice(0, 240))}</description>\n    <pubDate>${new Date().toUTCString()}</pubDate>\n  </item>`
  )
  .join('\n');

fs.writeFileSync(
  path.join(outDir, 'rss.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n<channel>\n  <title>${esc(config.siteName)}</title>\n  <link>${esc(config.siteUrl)}/</link>\n  <description>${esc(config.tagline || config.description || config.siteName)}</description>\n  <language>pt-br</language>\n${rssItems}\n</channel>\n</rss>\n`
);

if (config.adsenseId) {
  const pubId = config.adsenseId.replace(/^ca-/, '');
  fs.writeFileSync(path.join(outDir, 'ads.txt'), `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`);
}

console.log(`Micro-site gerado com sucesso (${urls.length} URLs): ${outDir}`);
