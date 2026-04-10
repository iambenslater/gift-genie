import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';

export default function Share() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/gifts/share/${token}`)
      .then((r) => {
        if (!r.ok) throw new Error('Share link not found');
        return r.json();
      })
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🔗</div>
        <h3>Link not found</h3>
        <p>This share link may have expired or doesn't exist.</p>
      </div>
    );
  }

  const { search, products } = data;

  return (
    <div>
      {/* Simple header for shared view */}
      <div className="app-header">
        <div className="header-inner">
          <a href="https://gifts.geniejam.com" className="header-brand">
            🎁 Gift Genie
          </a>
          <a href="https://my.geniejam.com" className="hub-link">
            My Genie Jam Hub
          </a>
        </div>
      </div>

      <div className="container">
        <div style={{ padding: 'var(--space-lg) 0' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 'var(--space-sm)' }}>
            Gift ideas for {search.recipient_name}'s {search.occasion} 🎁
          </h1>
          <p style={{ color: 'var(--text-light)' }}>
            Curated by Gift Genie — find the perfect present.
          </p>
        </div>

        <div className="product-grid">
          {products.map((product) => (
            <div key={product.id} className="product-card">
              {product.image_url && (
                <img src={product.image_url} alt={product.title} className="product-image" />
              )}
              <div className="product-info">
                <div className="product-title">{product.title}</div>
                <div className="product-merchant">{product.merchant_name}</div>
                <div className="product-price">
                  ${(product.price_min || 0).toFixed(2)}
                  {product.currency && product.currency !== 'AUD' ? ` ${product.currency}` : ''}
                </div>
                {product.checkout_url && (
                  <a
                    href={product.checkout_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-buy"
                    style={{ textAlign: 'center', display: 'block', textDecoration: 'none' }}
                  >
                    Buy Now →
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>

        <footer className="footer">
          <p>
            Powered by{' '}
            <a href="https://gifts.geniejam.com">Gift Genie</a> — part of{' '}
            <a href="https://my.geniejam.com">Genie Jam</a>
          </p>
        </footer>
      </div>
    </div>
  );
}
