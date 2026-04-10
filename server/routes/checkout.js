import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { createCheckout, completeCheckout } from '../shopify.js';
import db from '../db.js';

const router = Router();

// Create checkout session
router.post('/create', requireAuth, async (req, res) => {
  try {
    const { variantId, shopId, quantity } = req.body;
    if (!variantId || !shopId) {
      return res.status(400).json({ error: 'variantId and shopId are required' });
    }

    const result = await createCheckout({
      variantId,
      shopId,
      quantity: quantity || 1,
      buyerEmail: req.user.email,
    });

    res.json(result);
  } catch (err) {
    console.error('Checkout create error:', err);
    res.status(500).json({ error: 'Failed to create checkout' });
  }
});

// Complete checkout
router.post('/complete', requireAuth, async (req, res) => {
  try {
    const { checkoutId, paymentToken, giftResultId } = req.body;
    if (!checkoutId || !paymentToken) {
      return res.status(400).json({ error: 'checkoutId and paymentToken are required' });
    }

    const result = await completeCheckout({ checkoutId, paymentToken });

    // Mark as purchased
    if (giftResultId && result.status === 'completed') {
      db.prepare('UPDATE gift_results SET purchased = 1 WHERE id = ?').run(giftResultId);
    }

    res.json(result);
  } catch (err) {
    console.error('Checkout complete error:', err);
    res.status(500).json({ error: 'Failed to complete checkout' });
  }
});

export default router;
