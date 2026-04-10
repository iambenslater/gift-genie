import { useState } from 'react';

export default function CheckoutModal({ product, onClose }) {
  const [status, setStatus] = useState('idle'); // idle | creating | escalation | completing | completed | error
  const [checkoutData, setCheckoutData] = useState(null);
  const [error, setError] = useState('');

  const price = product.price_min || product.price?.min || 0;
  const image = product.image_url || product.image || '';
  const merchant = product.merchant_name || product.merchant || '';

  async function handleCreateCheckout() {
    setStatus('creating');
    setError('');

    try {
      const res = await fetch('/api/gifts/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          variantId: product.variant_id || product.variantId,
          shopId: product.shop_id || product.shopId,
          quantity: 1,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed');

      setCheckoutData(data);

      if (data.status === 'requires_escalation') {
        setStatus('escalation');
      } else if (data.status === 'ready_for_complete') {
        setStatus('completing');
      } else if (data.status === 'completed') {
        setStatus('completed');
      } else {
        // Default: escalate to merchant
        setStatus('escalation');
      }
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }

  async function handleComplete() {
    setStatus('completing');
    setError('');

    try {
      const res = await fetch('/api/gifts/checkout/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          checkoutId: checkoutData.checkout_id,
          paymentToken: checkoutData.payment_token,
          giftResultId: product.id,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed');

      setStatus('completed');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🛍 Complete Your Purchase</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        {/* Product summary */}
        <div className="checkout-product">
          {image && (
            <img src={image} alt={product.title} />
          )}
          <div className="checkout-product-info">
            <h3>{product.title}</h3>
            {merchant && <p style={{ fontSize: '0.85rem', color: 'var(--text-lighter)' }}>{merchant}</p>}
            <p className="price">${price.toFixed(2)}</p>
          </div>
        </div>

        {/* Status states */}
        {status === 'idle' && (
          <button className="btn btn-primary btn-block btn-lg" onClick={handleCreateCheckout}>
            Proceed to Checkout
          </button>
        )}

        {status === 'creating' && (
          <div style={{ textAlign: 'center', padding: 'var(--space-lg)' }}>
            <div className="loading-spinner" style={{ margin: '0 auto var(--space-base)' }} />
            <p style={{ color: 'var(--text-light)' }}>Setting up your checkout...</p>
          </div>
        )}

        {status === 'escalation' && (
          <div className="escalation-notice">
            <p>This merchant needs a little more info from you.</p>
            <a
              href={checkoutData?.continue_url || checkoutData?.checkout_url || product.checkout_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-lg"
              style={{ textDecoration: 'none' }}
            >
              Continue on Merchant Site →
            </a>
          </div>
        )}

        {status === 'completing' && (
          <div style={{ textAlign: 'center', padding: 'var(--space-lg)' }}>
            <div className="loading-spinner" style={{ margin: '0 auto var(--space-base)' }} />
            <p style={{ color: 'var(--text-light)' }}>Completing your purchase...</p>
          </div>
        )}

        {status === 'completed' && (
          <div className="checkout-success">
            <div className="success-icon">🎉</div>
            <h3 style={{ marginBottom: 'var(--space-sm)' }}>Order Confirmed!</h3>
            <p style={{ color: 'var(--text-light)', marginBottom: 'var(--space-lg)' }}>
              Your gift is on its way. They're going to love it.
            </p>
            <button className="btn btn-primary" onClick={onClose}>
              Back to Gifts
            </button>
          </div>
        )}

        {status === 'error' && (
          <div>
            <div className="error-banner">{error}</div>
            <button className="btn btn-primary btn-block" onClick={handleCreateCheckout}>
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
