import { useNavigate } from 'react-router-dom';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="landing">
      {/* Hero */}
      <section className="hero">
        <h1>Find the perfect gift. Like magic. 🎁</h1>
        <p>
          Tell us who it's for and Gift Genie searches thousands of stores to find
          something they'll actually love.
        </p>

        <button
          className="btn btn-primary btn-lg"
          onClick={() => navigate('/onboarding')}
        >
          Get Started
        </button>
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
