import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const APP_ID = '18340100017';
const SECRET = 'XSDMXZSUKTCIDHE2IN3VDCEKB5P3I6B3';
const ENDPOINT = 'https://open-api.affiliate.shopee.com.br/graphql';

async function searchShopee(keyword) {
  const query = `query { productOfferV2(keyword: "${keyword}", listType: 0, sortType: 2, limit: 20) { nodes { productName imageUrl offerLink priceMin commissionRate sales } } }`;
  const payload = JSON.stringify({ query });
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto
    .createHash('sha256')
    .update(`${APP_ID}${timestamp}${payload}${SECRET}`)
    .digest('hex');

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `SHA256 Credential=${APP_ID}, Timestamp=${timestamp}, Signature=${signature}`,
    },
    body: payload,
  });

  const data = await res.json();
  const nodes = data?.data?.productOfferV2?.nodes || [];

  const qualified = nodes.filter((n) => {
    const price = Number(n.priceMin || 0);
    const rate = Number(n.commissionRate || 0);
    const estCommission = price * rate;
    const sales = Number(n.sales || 0);
    return sales >= 5 && estCommission >= 40;
  });

  return qualified[0] || nodes.find((n) => Number(n.sales || 0) >= 5) || nodes[0] || null;
}

const sitesDir = path.join(process.cwd(), 'sites');
for (const file of fs.readdirSync(sitesDir).filter((f) => f.endsWith('.json'))) {
  const filePath = path.join(sitesDir, file);
  const config = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  console.log(`Sincronizando Shopee: ${config.slug}`);

  const fallbackKeyword = config.slug.replace(/-/g, ' ');
  for (const prod of config.products || []) {
    const shortKeyword = prod.name.replace(/[^\w\sÀ-ÿ]/g, ' ').split(/\s+/).slice(0, 3).join(' ');
    const item = (await searchShopee(shortKeyword)) || (await searchShopee(fallbackKeyword));
    if (item) {
      const est = (Number(item.priceMin || 0) * Number(item.commissionRate || 0)).toFixed(2);
      prod.image = item.imageUrl;
      prod.shopeeUrl = item.offerLink;
      console.log(`  + ${prod.name} | Vendas: ${item.sales} | Comissao est.: R$${est} -> ${item.offerLink}`);
    }
  }

  for (const faq of config.faqs || []) {
    const firstProd = config.products?.[0];
    if (firstProd?.shopeeUrl) {
      faq.shopeeUrl = firstProd.shopeeUrl;
    }
  }

  fs.writeFileSync(filePath, JSON.stringify(config, null, 2), 'utf-8');
}
console.log('Sincronizacao Shopee concluida!');
