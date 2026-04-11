import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import sgMail from '@sendgrid/mail';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { searchGifts } from '../shopify.js';
import db from '../db.js';

const router = Router();

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

// Parse a free-text gift query into structured fields
function parseQuery(text) {
  // Budget detection
  let budget = '20-50';
  if (/\$?\s*100\s*\+|over\s+\$?\s*100|more\s+than\s+\$?\s*100|\$?\s*1[5-9]\d|\$?\s*[2-9]\d\d/i.test(text)) {
    budget = '100+';
  } else if (/\$?\s*5\d\s*[-–to]+\s*\$?\s*100|\$?\s*[6-9]\d\b/i.test(text)) {
    budget = '50-100';
  } else if (/under\s+\$?\s*20|less\s+than\s+\$?\s*20|\$?\s*1\d\b/i.test(text)) {
    budget = 'under-20';
  } else if (/\$?\s*[2-4]\d\b|\$?\s*20\s*[-–to]+\s*\$?\s*50/i.test(text)) {
    budget = '20-50';
  }

  // Age detection
  let recipientAge = null;
  const ageMatch = text.match(/(\d+)\s*[-–]?\s*year\s*[-–]?\s*old|age[d]?\s+(\d+)|(\d+)\s*yo\b/i);
  if (ageMatch) recipientAge = parseInt(ageMatch[1] || ageMatch[2] || ageMatch[3]);

  // Occasion detection
  let occasion = 'other';
  if (/birthday/i.test(text)) occasion = 'birthday';
  else if (/christmas|xmas/i.test(text)) occasion = 'christmas';
  else if (/easter/i.test(text)) occasion = 'easter';
  else if (/end\s+of\s+year|graduation/i.test(text)) occasion = 'end-of-year';
  else if (/just\s+because|no\s+reason|thinking\s+of/i.test(text)) occasion = 'just-because';

  // Recipient name — look for "for [Name]" pattern
  const nameMatch = text.match(/\bfor\s+(?:my\s+)?(?:\w+\s+)?([A-Z][a-z]{1,15})\b/);
  const recipientName = nameMatch?.[1] || 'them';

  // Interests — use the full text as context (split into meaningful chunks)
  const interests = text
    .replace(/budget\s+(?:around|of|is|about)?\s*\$?\d+[^\s,]*/gi, '')
    .replace(/\b(?:birthday|christmas|easter|gift|present|for|my|their|year|old|budget|around|about)\b/gi, ' ')
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);

  if (!interests.length) interests.push(text);

  return { recipientName, recipientAge, occasion, interests, budget };
}

// Search for gifts
router.post('/search', optionalAuth, async (req, res) => {
  try {
    const { query, location } = req.body;

    if (!query?.trim()) {
      return res.status(400).json({ error: 'Please describe who you are shopping for.' });
    }

    const { recipientName, recipientAge, occasion, interests, budget } = parseQuery(query);

    // Store search
    const { min, max } = {
      'under-20': { min: 0, max: 20 },
      '20-50': { min: 20, max: 50 },
      '50-100': { min: 50, max: 100 },
      '100+': { min: 100, max: 500 },
    }[budget];

    const ageNum = recipientAge;
    const result = db.prepare(`
      INSERT INTO gift_searches (user_email, recipient_name, recipient_age, occasion, interests, budget_min, budget_max)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user?.email || 'anonymous',
      recipientName,
      ageNum,
      occasion,
      JSON.stringify(interests),
      min,
      max
    );
    const searchId = result.lastInsertRowid;

    // Search Shopify — pass the full query as context
    const products = await searchGifts({
      interests,
      age: ageNum || 25,
      budget,
      location: location || 'AU',
      freeText: query,
    });

    // Store results
    for (const p of products) {
      db.prepare(`
        INSERT INTO gift_results (search_id, upid, title, description, price_min, price_max, currency, image_url, merchant_name, checkout_url, variant_id, shop_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        searchId,
        p.upid || '',
        p.title || '',
        p.description || '',
        Number(p.price?.min) || 0,
        Number(p.price?.max) || 0,
        String(p.price?.currency || 'AUD'),
        p.image || '',
        p.merchant || '',
        p.checkoutUrl || '',
        p.variantId || '',
        p.shopId || ''
      );
    }

    // Return products with DB IDs
    const stored = db
      .prepare('SELECT * FROM gift_results WHERE search_id = ?')
      .all(searchId);

    res.json({ searchId, products: stored });
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Gift search failed. Please try again.' });
  }
});

// Save a gift
router.post('/save', requireAuth, (req, res) => {
  const { itemId } = req.body;
  if (!itemId) return res.status(400).json({ error: 'itemId required' });

  db.prepare('UPDATE gift_results SET saved = 1 WHERE id = ?').run(itemId);
  res.json({ success: true });
});

// Unsave a gift
router.delete('/save/:itemId', requireAuth, (req, res) => {
  db.prepare('UPDATE gift_results SET saved = 0 WHERE id = ?').run(req.params.itemId);
  res.json({ success: true });
});

// Get all saved gifts
router.get('/saved', requireAuth, (req, res) => {
  const saved = db
    .prepare(`
      SELECT gr.*, gs.recipient_name, gs.occasion
      FROM gift_results gr
      JOIN gift_searches gs ON gr.search_id = gs.id
      WHERE gs.user_email = ? AND gr.saved = 1
      ORDER BY gr.created_at DESC
    `)
    .all(req.user.email);

  res.json({ gifts: saved });
});

// Share a gift list
router.post('/list/share', requireAuth, async (req, res) => {
  try {
    const { searchId } = req.body;
    if (!searchId) return res.status(400).json({ error: 'searchId required' });

    const shareToken = uuidv4();
    db.prepare('INSERT INTO gift_shares (share_token, search_id, user_email) VALUES (?, ?, ?)')
      .run(shareToken, searchId, req.user.email);

    const shareUrl = `${process.env.APP_URL}/share/${shareToken}`;

    // Send share email
    if (process.env.SENDGRID_API_KEY) {
      const search = db.prepare('SELECT * FROM gift_searches WHERE id = ?').get(searchId);
      await sgMail.send({
        to: req.user.email,
        from: { email: process.env.FROM_EMAIL, name: process.env.FROM_NAME },
        subject: `Gift ideas for ${search?.recipient_name || 'your little one'} 🎁`,
        html: `
          <p>Here's your curated gift list from Gift Genie!</p>
          <p><a href="${shareUrl}" style="display:inline-block;padding:12px 24px;background:#F38181;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">View Gift List →</a></p>
          <p style="color:#666;font-size:14px;">Share this link with family or friends so they can see the gift ideas too.</p>
        `,
      });
    }

    res.json({ shareUrl, shareToken });
  } catch (err) {
    console.error('Share error:', err);
    res.status(500).json({ error: 'Failed to create share link' });
  }
});

// Public shared list (no auth)
router.get('/share/:token', (req, res) => {
  const share = db.prepare('SELECT * FROM gift_shares WHERE share_token = ?').get(req.params.token);
  if (!share) return res.status(404).json({ error: 'Share link not found' });

  const search = db.prepare('SELECT * FROM gift_searches WHERE id = ?').get(share.search_id);
  const products = db.prepare('SELECT * FROM gift_results WHERE search_id = ?').all(share.search_id);

  res.json({ search, products });
});

// Digest endpoint for Hub daily email
router.get('/digest', requireAuth, (req, res) => {
  const saved = db
    .prepare(`
      SELECT gr.*, gs.recipient_name, gs.occasion
      FROM gift_results gr
      JOIN gift_searches gs ON gr.search_id = gs.id
      WHERE gs.user_email = ? AND gr.saved = 1 AND gr.purchased = 0
      ORDER BY gr.created_at DESC
      LIMIT 3
    `)
    .all(req.user.email);

  if (!saved.length) {
    return res.json({ app: 'Gift Genie', appUrl: process.env.APP_URL, hasContent: false });
  }

  const search = db
    .prepare('SELECT * FROM gift_searches WHERE id = ?')
    .get(saved[0].search_id);

  res.json({
    app: 'Gift Genie',
    appUrl: process.env.APP_URL,
    hasContent: true,
    summary: `${saved.length} gift${saved.length > 1 ? 's' : ''} saved for ${search?.recipient_name || 'your child'}'s ${search?.occasion || 'occasion'}`,
    items: saved.map((g) => ({
      title: g.title,
      price: `$${(g.price_min || 0).toFixed(2)}`,
      image: g.image_url,
      buyUrl: `${process.env.APP_URL}/results?highlight=${g.id}`,
      merchant: g.merchant_name,
    })),
  });
});

export default router;
