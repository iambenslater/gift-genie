import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';
import ProductCard from '../components/ProductCard';
import CheckoutModal from '../components/CheckoutModal';
import CrossSell from '../components/CrossSell';

export default function Results() {
  const { user, searchResults } = useContext(AuthContext);
  const navigate = useNavigate();
  const [products, setProducts] = useState(searchResults?.products || []);
  const [checkoutItem, setCheckoutItem] = useState(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginSent, setLoginSent] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  function requireLogin() {
    if (!user) {
      setShowLoginPrompt(true);
      return true;
    }
    return false;
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await fetch('/api/auth/magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      setLoginSent(true);
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoginLoading(false);
    }
  }

  if (!searchResults) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🎁</div>
        <h3>No results yet</h3>
        <p>Start a new gift search to see recommendations.</p>
        <button className="btn btn-primary" onClick={() => navigate('/onboarding')}>
          Start Searching
        </button>
      </div>
    );
  }

  async function handleSave(product) {
    if (requireLogin()) return;
    const newSaved = product.saved ? 0 : 1;
    try {
      if (newSaved) {
        await fetch('/api/gifts/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ itemId: product.id }),
        });
      } else {
        await fetch(`/api/gifts/save/${product.id}`, {
          method: 'DELETE',
          credentials: 'include',
        });
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, saved: newSaved } : p))
      );
    } catch (err) {
      console.error('Save error:', err);
    }
  }

  async function handleShare() {
    if (requireLogin()) return;
    setShareLoading(true);
    try {
      const res = await fetch('/api/gifts/list/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ searchId: searchResults.searchId }),
      });
      const data = await res.json();
      if (res.ok) setShareUrl(data.shareUrl);
    } catch (err) {
      console.error('Share error:', err);
    } finally {
      setShareLoading(false);
    }
  }

  const search = searchResults.search || {};
  const occasion = search.occasion || 'occasion';
  const name = search.recipient_name || products[0]?.recipient_name || 'your child';

  return (
    <div className="container">
      <div className="results-header">
        <div>
          <h1>
            Gifts for {name}'s {occasion} 🎁
          </h1>
          {search.budget_min != null && (
            <span className="badge">
              ${search.budget_min}–${search.budget_max}
            </span>
          )}
        </div>
        <div className="results-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/onboarding')}>
            Refine
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleShare}
            disabled={shareLoading}
          >
            {shareLoading ? 'Sharing...' : 'Save & Share List'}
          </button>
        </div>
      </div>

      {shareUrl && (
        <div className="success-banner">
          List shared! Link sent to your email. <a href={shareUrl}>View shared list</a>
        </div>
      )}

      <div className="product-grid">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onSave={() => handleSave(product)}
            onBuy={() => requireLogin() || setCheckoutItem(product)}
          />
        ))}
      </div>

      {occasion === 'birthday' && <CrossSell />}

      {checkoutItem && (
        <CheckoutModal
          product={checkoutItem}
          onClose={() => setCheckoutItem(null)}
        />
      )}

      {showLoginPrompt && (
        <div className="modal-overlay" onClick={() => setShowLoginPrompt(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowLoginPrompt(false)}>
              ×
            </button>
            <h2>Sign in to save gifts</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-lg)' }}>
              Enter your email and we'll send you a magic link — no password needed.
            </p>
            {loginSent ? (
              <div style={{ textAlign: 'center', padding: 'var(--space-lg) 0' }}>
                <p style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                  ✨ Check your email for a magic link!
                </p>
                <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-sm)' }}>
                  Come back after signing in to save and share gifts.
                </p>
              </div>
            ) : (
              <form onSubmit={handleLoginSubmit}>
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                  style={{ width: '100%', marginBottom: 'var(--space-md)' }}
                />
                {loginError && (
                  <p style={{ color: 'var(--error)', marginBottom: 'var(--space-sm)', fontSize: '0.9rem' }}>
                    {loginError}
                  </p>
                )}
                <button
                  type="submit"
                  className="btn btn-primary btn-block btn-lg"
                  disabled={loginLoading}
                >
                  {loginLoading ? 'Sending...' : 'Send Magic Link'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
