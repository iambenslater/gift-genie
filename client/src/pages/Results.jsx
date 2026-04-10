import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';
import ProductCard from '../components/ProductCard';
import CheckoutModal from '../components/CheckoutModal';
import CrossSell from '../components/CrossSell';

export default function Results() {
  const { searchResults } = useContext(AuthContext);
  const navigate = useNavigate();
  const [products, setProducts] = useState(searchResults?.products || []);
  const [checkoutItem, setCheckoutItem] = useState(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareUrl, setShareUrl] = useState('');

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
            onBuy={() => setCheckoutItem(product)}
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
    </div>
  );
}
