export default function ProductCard({ product, onSave, onBuy }) {
  const price = product.price_min || product.price?.min || 0;
  const currency = product.currency || product.price?.currency || 'AUD';
  const image = product.image_url || product.image || '';
  const merchant = product.merchant_name || product.merchant || '';

  return (
    <div className="product-card">
      {image && (
        <img
          src={image}
          alt={product.title}
          className="product-image"
          loading="lazy"
        />
      )}
      <div className="product-info">
        <div className="product-title">{product.title}</div>
        {merchant && <div className="product-merchant">{merchant}</div>}
        <div className="product-price">
          ${price.toFixed(2)}
          {currency !== 'AUD' ? ` ${currency}` : ''}
        </div>
        <div className="product-actions">
          <button
            className={`btn-save ${product.saved ? 'saved' : ''}`}
            onClick={onSave}
          >
            {product.saved ? '♥ Saved' : '♡ Save'}
          </button>
          <button className="btn-buy" onClick={onBuy}>
            Buy Now →
          </button>
        </div>
      </div>
    </div>
  );
}
