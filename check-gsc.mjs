import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const rawCreds = process.env.GSC_SERVICE_ACCOUNT_JSON;
if (!rawCreds) {
  console.log('GSC_SERVICE_ACCOUNT_JSON not configured yet; skipping until 24h GSC propagation completes.');
  process.exit(0);
}

const creds = JSON.parse(rawCreds);
const PORTAL_URLS = [
  'https://portalencontragoias.com.br/',
  'https://portable-power-guide.pages.dev/',
  'https://eurowell-guide.pages.dev/',
  'https://cake-designer-guia.pages.dev/',
  'https://nails-master-guia.pages.dev/',
  'https://vitalbio-review.pages.dev/',
  'https://homestead-diy-guide.pages.dev/',
];

const b64url = (input) =>
  Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

async function getAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(
    JSON.stringify({
      iss: creds.client_email,
      scope: 'https://www.googleapis.com/auth/webmasters.readonly',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );
  const unsigned = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  const signature = b64url(signer.sign(creds.private_key));
  const jwt = `${unsigned}.${signature}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error(`OAuth token error (${tokenRes.status}): ${await tokenRes.text()}`);
  }
  const json = await tokenRes.json();
  return json.access_token;
}

const formatDate = (d) => d.toISOString().split('T')[0];
const endDate = new Date();
const startDate = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

const accessToken = await getAccessToken();
const authHeaders = {
  Authorization: `Bearer ${accessToken}`,
  Accept: 'application/json',
};

const sitesRes = await fetch('https://www.googleapis.com/webmasters/v3/sites', { headers: authHeaders });
if (!sitesRes.ok) {
  throw new Error(`GSC sites list error (${sitesRes.status}): ${await sitesRes.text()}`);
}
const sitesJson = await sitesRes.json();
const accessible = new Set((sitesJson.siteEntry || []).map((s) => s.siteUrl));
console.log(`Accessible GSC properties for ${creds.client_email}: ${accessible.size}`);

const alertFile = path.join(process.cwd(), 'gsc-alert.md');
if (accessible.size === 0) {
  const pendingMsg = `GSC OAuth2 + API OK, aguardando liberação de ${creds.client_email} nas propriedades do Search Console após propagação de 24h.`;
  console.log(pendingMsg);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Google Search Console API Audit\n\n${pendingMsg}\n`);
  }
  if (fs.existsSync(alertFile)) fs.unlinkSync(alertFile);
  process.exit(0);
}

const tableRows = [];
const alerts = [];

for (const siteUrl of PORTAL_URLS) {
  const enc = encodeURIComponent(siteUrl);
  let sitemapSummary = 'Sem sitemap';
  let submitted = 0;
  let indexed = 0;
  let clicks = 0;
  let impressions = 0;

  try {
    const smRes = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${enc}/sitemaps`, {
      headers: authHeaders,
    });
    if (smRes.status === 403 || smRes.status === 404) {
      alerts.push(`[GSC ACESSO NEGADO HTTP ${smRes.status}] ${siteUrl} (adicionar ${creds.client_email} como Restrito)`);
      tableRows.push(`| ${siteUrl} | HTTP ${smRes.status} | - | - | - | - |`);
      continue;
    }
    if (!smRes.ok) {
      throw new Error(`Sitemaps HTTP ${smRes.status}: ${await smRes.text()}`);
    }
    const smData = await smRes.json();
    const list = smData.sitemap || [];
    if (list.length > 0) {
      let errorsTotal = 0;
      let pendingCount = 0;
      for (const sm of list) {
        errorsTotal += Number(sm.errors || 0);
        if (sm.isPending) pendingCount += 1;
        for (const c of sm.contents || []) {
          submitted += Number(c.submitted || 0);
          indexed += Number(c.indexed || 0);
        }
      }
      sitemapSummary = errorsTotal > 0 ? `${errorsTotal} erro(s)` : pendingCount > 0 ? 'Pendente' : 'OK';
      if (errorsTotal > 0) {
        alerts.push(`[GSC SITEMAP ERRO (${errorsTotal})] ${siteUrl}`);
      }
    }

    const saRes = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${enc}/searchAnalytics/query`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        startDate: formatDate(startDate),
        endDate: formatDate(endDate),
      }),
    });
    if (saRes.ok) {
      const saData = await saRes.json();
      for (const r of saData.rows || []) {
        clicks += Number(r.clicks || 0);
        impressions += Number(r.impressions || 0);
      }
    }

    tableRows.push(`| ${siteUrl} | ${sitemapSummary} | ${submitted} | ${indexed} | ${clicks} | ${impressions} |`);
  } catch (err) {
    alerts.push(`[GSC ERRO] ${siteUrl}: ${err?.message || err}`);
    tableRows.push(`| ${siteUrl} | Erro | - | - | - | - |`);
  }
}

const reportMd = [
  `### Google Search Console API Audit (${formatDate(startDate)} a ${formatDate(endDate)})`,
  '',
  '| Propriedade | Sitemap | Enviadas | Indexadas (Sitemap) | Cliques (14d) | Impressões (14d) |',
  '|---|---|---:|---:|---:|---:|',
  ...tableRows,
  '',
].join('\n');

console.log(reportMd);
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${reportMd}\n`);
}

if (alerts.length > 0) {
  const alertMd = [
    `## Alerta Google Search Console (${formatDate(endDate)})`,
    '',
    ...alerts.map((a) => `- ${a}`),
    '',
    reportMd,
  ].join('\n');
  fs.writeFileSync(alertFile, alertMd, 'utf-8');
  console.log(`GSC alert written: ${alertFile}`);
} else if (fs.existsSync(alertFile)) {
  fs.unlinkSync(alertFile);
}
