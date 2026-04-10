import { useState, useEffect } from 'react';
import ProductCard from '../components/ProductCard';
import CheckoutModal from '../components/CheckoutModal';

export default function SavedGifts() {
  const [gifts, setGifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkoutItem, setCheckoutItem] = useState(null);

  useEffect(() => {
    fetchSaved();
  }, []);

  async function fetchSaved() {
    try {
      const res = await fetch('/api/gifts/saved', { credentials: 'include' });
      const data = await res.json();
      setGifts(data.gifts || []);
    } catch (err) {
      console.error('Fetch saved error:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleUnsave(product) {
    try {
      await fetch(`/api/gifts/save/${product.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      setGifts((prev) => prev.filter((g) => g.id !== product.id));
    } catch (err) {
      console.error('Unsave error:', err);
    }
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (!gifts.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">💝</div>
        <h3>No saved gifts yet</h3>
        <p>When you find gifts you love, save them here for later.</p>
      </div>
    );
  }

  // Group by recipient + occasion
  const groups = {};
  for (const gift of gifts) {
    const key = `${gift.recipient_name}-${gift.occasion}`;
    if (!groups[key]) {
      groups[key] = {
        name: gift.recipient_name,
        occasion: gift.occasion,
        items: [],
      };
    }
    groups[key].items.push(gift);
  }

  return (
    <div className="container">
      <h1 style={{ padding: 'var(--space-lg) 0 var(--space-base)', fontSize: '1.5rem', fontWeight: 700 }}>
        Saved Gifts 💝
      </h1>

      {Object.entries(groups).map(([key, group]) => (
        <div className="saved-group" key={key}>
          <div className="saved-group-header">
            {group.name}'s {group.occasion}
          </div>
          <div className="product-grid">
            {group.items.map((gift) => (
              <ProductCard
                key={gift.id}
                product={{ ...gift, saved: 1 }}
                onSave={() => handleUnsave(gift)}
                onBuy={() => setCheckoutItem(gift)}
              />
            ))}
          </div>
        </div>
      ))}

      {checkoutItem && (
        <CheckoutModal
          product={checkoutItem}
          onClose={() => setCheckoutItem(null)}
        />
      )}
    </div>
  );
}
