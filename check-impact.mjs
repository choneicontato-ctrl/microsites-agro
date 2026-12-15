import fs from 'node:fs';
import path from 'node:path';

const sid = process.env.IMPACT_ACCOUNT_SID;
const token = process.env.IMPACT_AUTH_TOKEN;

if (!sid || !token) {
  console.error('IMPACT_ACCOUNT_SID or IMPACT_AUTH_TOKEN not set.');
  process.exit(1);
}

const TARGET_BRANDS = [
  { key: 'anker', label: 'Anker', alertOnActive: false },
  { key: 'ecoflow', label: 'EcoFlow', alertOnActive: true },
  { key: 'bluetti', label: 'Bluetti', alertOnActive: true },
  { key: 'jackery', label: 'Jackery', alertOnActive: true },
];

const auth = Buffer.from(`${sid}:${token}`).toString('base64');
const url = `https://api.impact.com/Mediapartners/${encodeURIComponent(sid)}/Campaigns?PageSize=100`;

const res = await fetch(url, {
  headers: {
    Authorization: `Basic ${auth}`,
    Accept: 'application/json',
  },
});

if (!res.ok) {
  const errBody = await res.text();
  console.error(`Impact.com API error (${res.status}): ${errBody}`);
  process.exit(1);
}

const data = await res.json();
const campaigns = data.Campaigns || data.campaigns || [];
console.log(`Total Impact.com campaigns returned: ${campaigns.length}`);

const rows = [];
const approvedAlerts = [];

for (const brand of TARGET_BRANDS) {
  const match = campaigns.find((c) => {
    const hay = `${c.CampaignName || ''} ${c.AdvertiserName || ''} ${c.CampaignUrl || ''}`.toLowerCase();
    return hay.includes(brand.key);
  });

  if (!match) {
    rows.push(`| ${brand.label} | N/A | PENDING / NOT_IN_ACTIVE_LIST | - |`);
    continue;
  }

  const campaignId = match.CampaignId || match.Id || 'N/A';
  const status = String(match.ContractStatus || match.CampaignStatus || match.InsertionOrderStatus || 'UNKNOWN').toUpperCase();
  const trackingLink = match.TrackingLink || '-';
  rows.push(`| ${brand.label} | ${campaignId} | ${status} | ${trackingLink} |`);

  if (brand.alertOnActive && status === 'ACTIVE') {
    approvedAlerts.push({
      brand: brand.label,
      campaignId,
      name: match.CampaignName || brand.label,
      status,
      trackingLink,
    });
  }
}

const summaryMd = [
  '### Impact.com API Monitor',
  '',
  '| Marca | Campaign ID | Status | Tracking Link |',
  '|---|---|---|---|',
  ...rows,
  '',
].join('\n');

console.log(summaryMd);
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summaryMd}\n`);
}

const alertFile = path.join(process.cwd(), 'impact-alert.md');
if (approvedAlerts.length > 0) {
  const alertMd = [
    `## Marcas Aprovadas na Impact.com (${new Date().toISOString().split('T')[0]})`,
    '',
    'As seguintes candidaturas monitoradas para o `portable-power-guide.pages.dev` ficaram **ACTIVE** na Impact.com API:',
    '',
    ...approvedAlerts.map(
      (a) => `- **${a.brand}** (${a.name}, ID \`${a.campaignId}\`) — Status: \`${a.status}\` | Tracking Link: \`${a.trackingLink}\``
    ),
    '',
    'Próximo passo: atualizar os links em `portable-power-guide/site.config.json` e republicar.',
  ].join('\n');
  fs.writeFileSync(alertFile, alertMd, 'utf-8');
  console.log(`Alert file written: ${alertFile}`);
} else if (fs.existsSync(alertFile)) {
  fs.unlinkSync(alertFile);
}
