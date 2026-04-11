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

async function callMCP(url, toolName, args) {
  const token = await getToken();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      method: 'tools/call',
      id: Date.now(),
      params: {
        name: toolName,
        arguments: args,
      },
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message || JSON.stringify(data.error));
  return data.result;
}

function buildQueries(interests, age) {
  const isAdult = age >= 18;
  const ageLabel = age <= 3 ? 'toddler'
    : age <= 6 ? 'young child'
    : age <= 10 ? 'kid'
    : age <= 17 ? 'teen'
    : age <= 30 ? 'young adult'
    : age <= 60 ? 'adult'
    : 'senior';

  const queries = [];
  const primary = interests.slice(0, 3).join(' ');

  if (isAdult) {
    // Adult queries — no "toy", use gift/present for adults
    queries.push(`${primary} gift for ${age} year old`);
    if (interests.length > 1) {
      queries.push(`${interests[0]} ${interests[1]} gift for her him adult`);
    }
    queries.push(`${interests[0]} present for ${ageLabel}`);
  } else {
    // Kids/teen queries
    queries.push(`${primary} gift ${ageLabel}`);
    if (interests.length > 2) {
      queries.push(`${interests[1]} ${interests[interests.length - 1]} toy ${age} year old`);
    }
    queries.push(`${interests[0]} present for ${age} year old`);
  }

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

export async function searchGifts({ interests, age, budget, location = 'AU', freeText }) {
  const queries = freeText
    ? [freeText, ...buildQueries(interests, age).slice(0, 2)]
    : buildQueries(interests, age);
  const { min, max } = parseBudget(budget);

  const results = await Promise.all(
    queries.map((q) =>
      callMCP(process.env.SHOPIFY_CATALOG_MCP_URL, 'search_global_products', {
        query: q,
        context: freeText || `Gift for a ${age >= 18 ? age + ' year old adult' : age + ' year old child'}. Budget ${min}-${max} AUD. Ships to ${location}.`,
        min_price: min,
        max_price: max,
        ships_to: location,
        available_for_sale: true,
        products_limit: 10,
      }).catch((err) => {
        console.error('Shopify search error:', err.message);
        return null;
      })
    )
  );

  // Parse MCP response — results come as content array with text
  const allOffers = [];
  for (const result of results) {
    if (!result?.content) continue;
    for (const block of result.content) {
      if (block.type === 'text') {
        try {
          const parsed = JSON.parse(block.text);
          if (parsed.offers) allOffers.push(...parsed.offers);
          else if (Array.isArray(parsed)) allOffers.push(...parsed);
        } catch {
          // not JSON, skip
        }
      }
    }
  }

  // Deduplicate by id, return top 12
  const seen = new Set();
  const unique = [];
  for (const offer of allOffers) {
    const id = offer.id || offer.upid || offer.title;
    if (id && !seen.has(id)) {
      seen.add(id);
      const firstVariant = offer.variants?.[0];
      const priceRange = offer.priceRange || {};
      // Prices come in cents (e.g. 2695 = $26.95)
      const minPrice = priceRange.min?.amount ? priceRange.min.amount / 100 : 0;
      const maxPrice = priceRange.max?.amount ? priceRange.max.amount / 100 : 0;
      const currency = priceRange.min?.currency || priceRange.max?.currency || 'AUD';
      unique.push({
        upid: offer.id || '',
        title: offer.title || '',
        description: offer.description || offer.uniqueSellingPoint || '',
        price: {
          min: minPrice,
          max: maxPrice,
          currency,
        },
        image: offer.media?.[0]?.url || firstVariant?.media?.[0]?.url || '',
        merchant: firstVariant?.shop?.name || '',
        checkoutUrl: firstVariant?.checkoutUrl || firstVariant?.variantUrl || offer.lookupUrl || '',
        variantId: firstVariant?.id || '',
        shopId: firstVariant?.shop?.id || '',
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
