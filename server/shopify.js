let cachedToken = null;
let tokenExpiresAt = null;

async function getToken() {
  if (cachedToken && Date.now() < tokenExpiresAt - 60000) {
    return cachedToken;
  }
  const res = await fetch(process.env.SHOPIFY_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: process.env.SHOPIFY_CLIENT_ID,
      client_secret: process.env.SHOPIFY_CLIENT_SECRET,
    }),
  });
  if (!res.ok) {
    throw new Error(`Shopify token request failed: ${res.status}`);
  }
  const data = await res.json();
  cachedToken = data.access_token;
  tokenExpiresAt = Date.now() + data.expires_in * 1000;
  return cachedToken;
}

async function callMCP(url, method, params) {
  const token = await getToken();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      method,
      params,
      id: Date.now(),
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.result;
}

function buildQueries(interests, age) {
  const ageLabel = age <= 3 ? 'toddler' : age <= 6 ? 'young child' : age <= 10 ? 'kid' : 'teen';
  const queries = [];

  // Primary query: first 2-3 interests combined
  const primary = interests.slice(0, 3).join(' ');
  queries.push(`${primary} gift ${ageLabel}`);

  // Secondary: different interest combo
  if (interests.length > 2) {
    queries.push(`${interests[1]} ${interests[interests.length - 1]} toy ${age} year old`);
  }

  // Tertiary: single strongest interest + "present"
  queries.push(`${interests[0]} present for ${age} year old`);

  return queries;
}

function parseBudget(budget) {
  const map = {
    'under-20': { min: 0, max: 20 },
    '20-50': { min: 20, max: 50 },
    '50-100': { min: 50, max: 100 },
    '100+': { min: 100, max: 500 },
  };
  return map[budget] || { min: 0, max: 200 };
}

export async function searchGifts({ interests, age, budget, location = 'AU' }) {
  const queries = buildQueries(interests, age);
  const { min, max } = parseBudget(budget);

  const results = await Promise.all(
    queries.map((q) =>
      callMCP(process.env.SHOPIFY_CATALOG_MCP_URL, 'search_global_products', {
        query: q,
        price_min: min,
        price_max: max,
        location,
      }).catch(() => [])
    )
  );

  // Flatten, deduplicate by UPID, return top 12
  const seen = new Set();
  const unique = [];
  for (const product of results.flat()) {
    if (product?.upid && !seen.has(product.upid)) {
      seen.add(product.upid);
      unique.push({
        upid: product.upid,
        title: product.title,
        description: product.description || '',
        price: product.price || { min: 0, max: 0, currency: 'AUD' },
        image: product.image || product.images?.[0] || '',
        merchant: product.merchant || product.store_name || '',
        checkoutUrl: product.checkout_url || '',
        variantId: product.variant_id || product.default_variant_id || '',
        shopId: product.shop_id || '',
      });
    }
  }

  // Shuffle for variety, return top 12
  for (let i = unique.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [unique[i], unique[j]] = [unique[j], unique[i]];
  }

  return unique.slice(0, 12);
}

export async function createCheckout({ variantId, shopId, quantity, buyerEmail }) {
  return callMCP(process.env.SHOPIFY_CHECKOUT_MCP_URL, 'create_checkout', {
    variant_id: variantId,
    shop_id: shopId,
    quantity: quantity || 1,
    buyer_email: buyerEmail,
  });
}

export async function completeCheckout({ checkoutId, paymentToken }) {
  return callMCP(process.env.SHOPIFY_CHECKOUT_MCP_URL, 'complete_checkout', {
    checkout_id: checkoutId,
    payment_token: paymentToken,
  });
}
