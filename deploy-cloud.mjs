import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const INDEXNOW_KEY = '4f8a2c9e1b7d3a6f5e0c8d2a9b4e7f1c';
const BRANCH_MAP = {
  'bomba-solar-roca': 'Y',
  'cerca-eletrica-rural': 'Y',
  'rocadeira-rural': 'y',
  'triturador-forrageiro': 'y',
};

const sitesDir = path.join(process.cwd(), 'sites');
const changedSlugsFile = path.join(process.cwd(), '.changed-slugs.txt');
const allMode = process.argv.includes('--all');
const slugsArg = process.argv.find((a) => a.startsWith('--slugs='));

let targetSlugs = [];
if (allMode) {
  targetSlugs = fs.readdirSync(sitesDir).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
} else if (slugsArg) {
  targetSlugs = slugsArg.split('=')[1].split(',').map((s) => s.trim()).filter(Boolean);
} else if (fs.existsSync(changedSlugsFile)) {
  targetSlugs = fs.readFileSync(changedSlugsFile, 'utf-8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

if (targetSlugs.length === 0) {
  console.log('No micro-sites queued for deploy.');
  process.exit(0);
}

const ok = [];
const failed = [];

for (const slug of targetSlugs) {
  const jsonPath = path.join(sitesDir, `${slug}.json`);
  if (!fs.existsSync(jsonPath)) {
    failed.push(`${slug}: config not found (${jsonPath})`);
    continue;
  }

  try {
    const config = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
    const projectName = config.projectName || slug;
    const branch = BRANCH_MAP[projectName] || 'production';
    const hostDomain = `${projectName}.pages.dev`;

    console.log(`\n=== Building and deploying: ${projectName} (branch: ${branch}) ===`);
    execFileSync('node', ['generator.mjs', jsonPath], { stdio: 'inherit' });

    const wranglerBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    execFileSync(
      wranglerBin,
      ['--yes', 'wrangler', 'pages', 'deploy', path.join('dist', config.slug || slug), `--project-name=${projectName}`, `--branch=${branch}`],
      { stdio: 'inherit' }
    );

    try {
      const idxRes = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: hostDomain,
          key: INDEXNOW_KEY,
          keyLocation: `https://${hostDomain}/${INDEXNOW_KEY}.txt`,
          urlList: [`https://${hostDomain}/`],
        }),
      });
      console.log(`IndexNow [${projectName}]: HTTP ${idxRes.status}`);
    } catch (idxErr) {
      console.warn(`IndexNow warning [${projectName}]:`, idxErr?.message || idxErr);
    }

    ok.push(projectName);
  } catch (err) {
    console.error(`ERROR deploying ${slug}:`, err?.message || err);
    failed.push(`${slug}: ${err?.message || err}`);
  }
}

console.log(`\nDeployed successfully: ${ok.length}/${targetSlugs.length}`);
if (failed.length > 0) {
  console.error('Failed micro-sites:\n' + failed.map((f) => ` - ${f}`).join('\n'));
  process.exit(1);
}
