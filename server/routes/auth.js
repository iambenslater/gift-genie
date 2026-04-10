import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Proxy magic link request to Hub
router.post('/magic-link', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const hubRes = await fetch(`${process.env.HUB_API_URL}/auth/magic-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        redirect: `${process.env.APP_URL}/onboarding`,
        appName: 'Gift Genie',
      }),
    });

    const data = await hubRes.json();
    if (!hubRes.ok) {
      return res.status(hubRes.status).json(data);
    }
    res.json({ success: true, message: 'Magic link sent! Check your email.' });
  } catch (err) {
    console.error('Magic link error:', err);
    res.status(500).json({ error: 'Failed to send magic link' });
  }
});

// Fetch family profile from Hub
router.get('/family', requireAuth, async (req, res) => {
  try {
    const hubRes = await fetch(`${process.env.HUB_API_URL}/family`, {
      headers: {
        Authorization: `Bearer ${req.cookies?.gj_token}`,
      },
    });

    if (!hubRes.ok) {
      return res.status(hubRes.status).json({ error: 'Failed to fetch family profile' });
    }

    const data = await hubRes.json();
    res.json(data);
  } catch (err) {
    console.error('Family profile error:', err);
    res.status(500).json({ error: 'Failed to fetch family profile' });
  }
});

export default router;
