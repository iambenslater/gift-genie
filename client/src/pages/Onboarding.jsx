import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';
import { useContext } from 'react';

export default function Onboarding() {
  const { setSearchResults } = useContext(AuthContext);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/gifts/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ query: query.trim(), location: 'AU' }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Search failed');

      setSearchResults(data);
      navigate('/results');
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-emoji">🪄</div>
        <div className="loading-spinner" />
        <p>Your genie is searching thousands of stores...</p>
      </div>
    );
  }

  return (
    <div className="onboarding onboarding--freeform">
      <h2>Find the perfect gift.</h2>

      <div className="search-hints">
        <span>Who's it for?</span>
        <span>What's your budget?</span>
        <span>What are they like?</span>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <form onSubmit={handleSearch}>
        <textarea
          className="freeform-input"
          placeholder="e.g. Birthday gift for my 44-year-old mum who loves gardening and wine, budget around $80"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          rows={4}
          autoFocus
        />
        <button
          type="submit"
          className="btn btn-primary btn-block btn-lg"
          disabled={!query.trim()}
          style={{ marginTop: 'var(--space-lg)' }}
        >
          Find Gifts 🪄
        </button>
      </form>
    </div>
  );
}
