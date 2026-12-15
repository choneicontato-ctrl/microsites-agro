import fs from 'node:fs';
import path from 'node:path';

const INDEXNOW_KEY = '4f8a2c9e1b7d3a6f5e0c8d2a9b4e7f1c';

const PORTALS = [
  { name: 'Portal Encontra Goiás', url: 'https://portalencontragoias.com.br', ga4: 'G-38WQB65798', checkNoAgg: true },
  { name: 'Portable Power Guide', url: 'https://portable-power-guide.pages.dev', ga4: 'G-9L5TDNJ0F4', checkNoAgg: true },
  { name: 'EuroWell Guide', url: 'https://eurowell-guide.pages.dev', ga4: 'G-RJTTH0TEM3', checkNoAgg: true },
  { name: 'Cake Designer Guia', url: 'https://cake-designer-guia.pages.dev', ga4: 'G-RRVS4D3PW5', checkNoAgg: true },
  { name: 'Nails Master Guia', url: 'https://nails-master-guia.pages.dev', ga4: 'G-DTVLWKPC2S', checkNoAgg: true },
  { name: 'VitalBio Review', url: 'https://vitalbio-review.pages.dev', ga4: 'G-C40CK4476Q', checkNoAgg: true },
  { name: 'Homestead DIY Guide', url: 'https://homestead-diy-guide.pages.dev', ga4: 'G-9NT38RN3SY', checkNoAgg: true },
];

const REPOS = [
  'encontra-goias',
  'portable-power-guide',
  'eurowell-guide',
  'cake-designer-guia',
  'nails-master-guia',
  'vitalbio-review',
  'homestead-diy-guide',
  'microsites-agro',
];

const sitesDir = path.join(process.cwd(), 'sites');
const microsites = fs
  .readdirSync(sitesDir)
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => {
    const data = JSON.parse(fs.readFileSync(path.join(sitesDir, f), 'utf-8'));
    const slug = data.projectName || data.slug || f.replace(/\.json$/, '');
    return {
      name: data.siteName || slug,
      url: data.siteUrl || `https://${slug}.pages.dev`,
      ga4: 'G-5C6RFDL28T',
      checkNoAgg: true,
    };
  });

const allSites = [...PORTALS, ...microsites];
const alerts = [];
const okLogs = [];

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

console.log(`Checking ${allSites.length} live sites...`);
for (const site of allSites) {
  try {
    const res = await fetchWithTimeout(`${site.url}/`);
    if (res.status !== 200) {
      alerts.push(`[SITE HTTP ${res.status}] ${site.name} (${site.url}/)`);
    } else {
      const html = await res.text();
      if (site.ga4 && !html.includes(site.ga4)) {
        alerts.push(`[GA4 AUSENTE ${site.ga4}] ${site.name} (${site.url}/)`);
      }
      if (site.checkNoAgg && /AggregateRating/i.test(html)) {
        alerts.push(`[SCHEMA AGGREGATE_RATING DETECTADO] ${site.name} (${site.url}/)`);
      }
    }

    const smRes = await fetchWithTimeout(`${site.url}/sitemap.xml`);
    if (smRes.status !== 200) {
      alerts.push(`[SITEMAP HTTP ${smRes.status}] ${site.name} (${site.url}/sitemap.xml)`);
    } else {
      const smXml = await smRes.text();
      if (!smXml.includes('<urlset')) {
        alerts.push(`[SITEMAP INVALIDO] ${site.name} (${site.url}/sitemap.xml)`);
      }
    }

    okLogs.push(`OK: ${site.url}`);
  } catch (err) {
    alerts.push(`[SITE ERRO REDE] ${site.name} (${site.url}): ${err?.message || err}`);
  }
}

console.log('Sending weekly maintenance IndexNow pings for 7 portals...');
for (const portal of PORTALS) {
  try {
    const host = new URL(portal.url).host;
    const pingRes = await fetchWithTimeout('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        host,
        key: INDEXNOW_KEY,
        keyLocation: `https://${host}/${INDEXNOW_KEY}.txt`,
        urlList: [`https://${host}/`, `https://${host}/sitemap.xml`],
      }),
    });
    console.log(`IndexNow [${host}]: HTTP ${pingRes.status}`);
  } catch (err) {
    console.warn(`IndexNow warning [${portal.url}]: ${err?.message || err}`);
  }
}

console.log(`Checking GitHub Actions runs for ${REPOS.length} repositories...`);
const now = Date.now();
const tenDaysMs = 10 * 24 * 60 * 60 * 1000;
const ghHeaders = { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-watchdog' };
if (process.env.GITHUB_TOKEN) {
  ghHeaders.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

for (const repo of REPOS) {
  try {
    const apiUrl = `https://api.github.com/repos/choneicontato-ctrl/${repo}/actions/runs?per_page=3`;
    const res = await fetchWithTimeout(apiUrl, { headers: ghHeaders });
    if (!res.ok) {
      alerts.push(`[GITHUB API HTTP ${res.status}] choneicontato-ctrl/${repo}`);
      continue;
    }
    const json = await res.json();
    const runs = json.workflow_runs || [];
    const latestCompleted = runs.find((r) => r.status === 'completed');

    if (!latestCompleted) {
      if (runs.length === 0) {
        alerts.push(`[WORKFLOW SEM EXECUCOES] choneicontato-ctrl/${repo}`);
      } else {
        console.log(`Repo ${repo}: run currently in progress (${runs[0].status})`);
      }
      continue;
    }

    if (latestCompleted.conclusion !== 'success') {
      alerts.push(`[WORKFLOW FALHOU: ${latestCompleted.conclusion}] choneicontato-ctrl/${repo} (${latestCompleted.html_url})`);
    }

    const ageMs = now - new Date(latestCompleted.updated_at).getTime();
    if (ageMs > tenDaysMs) {
      const days = Math.round(ageMs / (24 * 60 * 60 * 1000));
      alerts.push(`[WORKFLOW PARADO HA ${days} DIAS] choneicontato-ctrl/${repo}`);
    }
    console.log(`Repo ${repo}: conclusion=${latestCompleted.conclusion}, updated=${latestCompleted.updated_at}`);
  } catch (err) {
    alerts.push(`[GITHUB CHECK ERRO] choneicontato-ctrl/${repo}: ${err?.message || err}`);
  }
}

const alertFile = path.join(process.cwd(), 'watchdog-alert.md');
if (alerts.length > 0) {
  const report = [
    `## Alerta Automático do Portfólio (${new Date().toISOString().split('T')[0]})`,
    '',
    `Foram detectados **${alerts.length}** problemas na checagem semanal de ${allSites.length} sites e ${REPOS.length} repositórios:`,
    '',
    ...alerts.map((a) => `- ${a}`),
    '',
    'Ação recomendada: verificar o respectivo workflow no GitHub Actions ou deploy no Cloudflare Pages.',
  ].join('\n');
  fs.writeFileSync(alertFile, report, 'utf-8');
  console.error(report);
  process.exit(2);
}

if (fs.existsSync(alertFile)) fs.unlinkSync(alertFile);
console.log(`Watchdog OK! ${allSites.length}/${allSites.length} sites e ${REPOS.length}/${REPOS.length} repos saudáveis.`);
