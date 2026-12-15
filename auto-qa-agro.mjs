import fs from 'node:fs';
import path from 'node:path';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.log('GEMINI_API_KEY not set; skipping daily Q&A generation.');
  process.exit(0);
}

const countArg = process.argv.find((a) => a.startsWith('--count='));
const parsedCount = Number.parseInt(countArg ? countArg.split('=')[1] : '4', 10);
const maxSites = Number.isFinite(parsedCount) && parsedCount > 0 ? parsedCount : 4;

const sitesDir = path.join(process.cwd(), 'sites');
const changedSlugsFile = path.join(process.cwd(), '.changed-slugs.txt');
const today = new Date().toISOString().split('T')[0];

const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

async function fetchGeminiWithRetry(url, options, maxRetries = 4) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Gemini API attempt ${attempt + 1}/${maxRetries + 1}...`);
      const res = await fetch(url, options);
      if (res.ok) return res;

      const errorBody = await res.text();
      if (!RETRYABLE_STATUSES.has(res.status)) {
        console.error(`Gemini API non-retryable error (${res.status}):`, errorBody);
        return null;
      }
      console.error(`Gemini API transient error (${res.status}) on attempt ${attempt + 1}/${maxRetries + 1}:`, errorBody);
    } catch (err) {
      console.error(`Gemini API network error on attempt ${attempt + 1}/${maxRetries + 1}:`, err?.message || err);
    }

    if (attempt < maxRetries) {
      const delayMs = 5000 * (2 ** attempt);
      console.log(`Waiting ${delayMs / 1000}s before retry ${attempt + 2}/${maxRetries + 1}...`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  console.error(`Gemini API failed after ${maxRetries + 1} attempts.`);
  return null;
}

const siteFiles = fs.readdirSync(sitesDir).filter((f) => f.endsWith('.json'));
const entries = siteFiles
  .map((file) => {
    const fullPath = path.join(sitesDir, file);
    const data = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
    return { file, fullPath, data };
  })
  .sort((a, b) => {
    const dateA = a.data.updatedAt || '2000-01-01';
    const dateB = b.data.updatedAt || '2000-01-01';
    if (dateA !== dateB) return dateA.localeCompare(dateB);
    const lenA = Array.isArray(a.data.faqs) ? a.data.faqs.length : 0;
    const lenB = Array.isArray(b.data.faqs) ? b.data.faqs.length : 0;
    if (lenA !== lenB) return lenA - lenB;
    return String(a.data.slug || a.file).localeCompare(String(b.data.slug || b.file));
  });

const selected = entries.slice(0, maxSites);
const changedSlugs = [];

for (const entry of selected) {
  const { data, fullPath } = entry;
  const slug = data.slug || path.basename(entry.file, '.json');
  const existingQuestions = (data.faqs || []).map((f) => f.question).filter(Boolean);
  const mainProduct = data.products?.[0]?.name || data.siteName || slug;

  const prompt = `Você é um especialista prático em equipamentos rurais, agronegócio e pesca no Brasil.
Crie 1 NOVA dúvida real de comprador/produtor rural (no estilo de perguntas reais do Google, TikTok, Instagram e Facebook) para o micro-site "${data.siteName}" (nicho: "${data.niche}", produto principal: "${mainProduct}").

Perguntas que JÁ existem neste site (NÃO repita nem parafraseie nenhuma delas):
${existingQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n')}

Regras obrigatórias:
- Escreva em português do Brasil claro, direto e útil para quem mora na fazenda, chácara, sítio ou pesca.
- NÃO invente preços específicos, descontos falsos, prazos falsos de entrega ou avaliações de clientes.
- Retorne APENAS JSON válido com exatamente estas 3 chaves:
  "question": pergunta objetiva (máximo 130 caracteres),
  "answer": resposta técnica e prática explicando o porquê (2 a 4 frases, sem markdown),
  "tip": 1 dica curta de conferência antes da compra (1 frase).`;

  const res = await fetchGeminiWithRetry(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      })
    }
  );

  if (!res) {
    console.warn(`Skipping ${slug} due to Gemini API unavailability.`);
    continue;
  }

  try {
    const json = await res.json();
    const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) {
      console.warn(`Empty response for ${slug}; skipping.`);
      continue;
    }

    const parsed = JSON.parse(raw);
    const question = String(parsed.question || '').trim();
    const answer = String(parsed.answer || '').trim();
    const tip = String(parsed.tip || '').trim();

    if (!question || !answer) {
      console.warn(`Incomplete Q&A JSON for ${slug}; skipping.`);
      continue;
    }

    const normQ = question.toLowerCase().replace(/[^a-z0-9]/g, '');
    const duplicate = (data.faqs || []).some(
      (f) => String(f.question || '').toLowerCase().replace(/[^a-z0-9]/g, '') === normQ
    );
    if (duplicate) {
      console.warn(`Duplicate question generated for ${slug}; skipping.`);
      continue;
    }

    data.faqs = Array.isArray(data.faqs) ? data.faqs : [];
    data.faqs.push({
      question,
      answer,
      tip: tip || 'Confira sempre as especificações técnicas e comentários reais de compradores no anúncio.',
      shopeeUrl: data.products?.[0]?.shopeeUrl || 'https://collshp.com/tradicaoagronegocio?view=storefront',
      mlUrl: `https://collshp.com/tradicaoagronegocio?view=storefront&utm_source=microsite&utm_medium=${encodeURIComponent(slug)}&utm_campaign=faq_auto`
    });
    data.updatedAt = today;

    fs.writeFileSync(fullPath, `${JSON.stringify(data, null, 2)}\n`, 'utf-8');
    changedSlugs.push(slug);
    console.log(`Updated Q&A for ${slug}: "${question}"`);
  } catch (err) {
    console.warn(`Failed parsing/updating ${slug}:`, err?.message || err);
  }
}

fs.writeFileSync(changedSlugsFile, `${changedSlugs.join('\n')}\n`, 'utf-8');
console.log(`Done. Updated ${changedSlugs.length}/${selected.length} micro-sites.`);
