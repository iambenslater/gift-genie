import { useState } from 'react';

export default function Landing() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="landing">
      {/* Hero */}
      <section className="hero">
        <h1>Find the perfect gift. Like magic. 🎁</h1>
        <p>
          Describe who it's for and Gift Genie searches thousands of stores to find
          something they'll actually love.
        </p>

        {sent ? (
          <div style={{ animation: 'fadeInScale 0.3s ease' }}>
            <p style={{ fontSize: '1.2rem', fontWeight: 600 }}>
              ✨ Check your email for a magic link!
            </p>
          </div>
        ) : (
          <form className="hero-form" onSubmit={handleSubmit}>
            <input
              type="email"
              className="input-glass"
              placeholder="Enter your email to get started"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? 'Sending...' : 'Get Started'}
            </button>
          </form>
        )}

        {error && (
          <p style={{ color: '#fecaca', marginTop: '0.75rem', fontSize: '0.9rem' }}>
            {error}
          </p>
        )}
      </section>

      {/* Features */}
      <section className="features">
        <div className="feature-card card">
          <div className="feature-icon">🛍</div>
          <h3>Real products from real stores</h3>
          <p>We search thousands of merchants worldwide to find gifts they'll actually want.</p>
        </div>
        <div className="feature-card card">
          <div className="feature-icon">🤖</div>
          <h3>Curated by AI for your child</h3>
          <p>Tell us their age, interests, and budget — our AI does the rest.</p>
        </div>
        <div className="feature-card card">
          <div className="feature-icon">💳</div>
          <h3>Buy without leaving the app</h3>
          <p>Complete your purchase right here. No extra accounts. No hassle.</p>
        </div>
      </section>

      {/* How It Works */}
      <section className="how-it-works">
        <h2>How It Works</h2>
        <div className="steps">
          <div className="step">
            <div className="step-number">1</div>
            <h3>Describe</h3>
            <p>Tell us who the gift is for, what they're into, and your budget.</p>
          </div>
          <div className="step">
            <div className="step-number">2</div>
            <h3>Discover</h3>
            <p>Our AI searches thousands of stores and picks the best matches.</p>
          </div>
          <div className="step">
            <div className="step-number">3</div>
            <h3>Delight</h3>
            <p>Buy the perfect gift in one tap. Share your list with family.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <p>
          Gift Genie is part of{' '}
          <a href="https://my.geniejam.com">Genie Jam</a> — apps that make
          parenting easier.
        </p>
      </footer>
    </div>
  );
}
