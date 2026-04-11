import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';

const OCCASIONS = [
  { id: 'birthday', emoji: '🎂', label: 'Birthday' },
  { id: 'christmas', emoji: '🎄', label: 'Christmas' },
  { id: 'easter', emoji: '🐣', label: 'Easter' },
  { id: 'end-of-year', emoji: '🏫', label: 'End of Year' },
  { id: 'just-because', emoji: '💝', label: 'Just Because' },
  { id: 'other', emoji: '🎉', label: 'Other' },
];

const BUDGETS = [
  { id: 'under-20', label: 'Under $20' },
  { id: '20-50', label: '$20 – $50' },
  { id: '50-100', label: '$50 – $100' },
  { id: '100+', label: '$100+' },
];

export default function Onboarding() {
  const { user, setSearchResults } = useContext(AuthContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [family, setFamily] = useState(null);
  const [selectedChild, setSelectedChild] = useState(null);

  const [recipientName, setRecipientName] = useState('');
  const [recipientAge, setRecipientAge] = useState('');
  const [occasion, setOccasion] = useState('');
  const [interestsText, setInterestsText] = useState('');
  const [budget, setBudget] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/auth/family', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.children?.length) setFamily(data);
      })
      .catch(() => {});
  }, []);

  function selectChild(child) {
    setSelectedChild(child);
    setRecipientName(child.name);
    setRecipientAge(child.age || '');
  }

  function canSearch() {
    return recipientName.trim() && occasion && interestsText.trim() && budget;
  }

  async function handleSearch(e) {
    e.preventDefault();
    if (!canSearch()) return;

    // Parse interests from free text — split by comma, newline, or semicolon
    const interests = interestsText
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/gifts/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          recipientName: recipientName.trim(),
          recipientAge: parseInt(recipientAge) || null,
          occasion,
          interests,
          budget,
          location: 'AU',
        }),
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
    <div className="onboarding">
      {error && <div className="error-banner">{error}</div>}

      <form onSubmit={handleSearch}>
        <h2>Who's the gift for?</h2>

        {/* Child quick-select if family profile exists */}
        {family?.children?.length > 0 && (
          <div className="child-pills" style={{ marginBottom: 'var(--space-lg)' }}>
            {family.children.map((child) => (
              <button
                type="button"
                key={child.id || child.name}
                className={`child-pill ${selectedChild?.name === child.name ? 'active' : ''}`}
                onClick={() => selectChild(child)}
              >
                {child.name}
              </button>
            ))}
            <button
              type="button"
              className={`child-pill ${selectedChild === 'other' ? 'active' : ''}`}
              onClick={() => { setSelectedChild('other'); setRecipientName(''); setRecipientAge(''); }}
            >
              Someone else
            </button>
          </div>
        )}

        <div className="form-row">
          <div className="input-group">
            <label>Their name</label>
            <input
              type="text"
              placeholder="e.g. Sarah"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              required
            />
          </div>
          <div className="input-group input-group--narrow">
            <label>Age <span className="label-optional">(optional)</span></label>
            <input
              type="number"
              placeholder="e.g. 44"
              min="1"
              max="120"
              value={recipientAge}
              onChange={(e) => setRecipientAge(e.target.value)}
            />
          </div>
        </div>

        <div className="input-group">
          <label>What's the occasion?</label>
          <div className="occasion-grid">
            {OCCASIONS.map((o) => (
              <button
                type="button"
                key={o.id}
                className={`btn-toggle ${occasion === o.id ? 'active' : ''}`}
                onClick={() => setOccasion(o.id)}
              >
                {o.emoji} {o.label}
              </button>
            ))}
          </div>
        </div>

        <div className="input-group">
          <label>What are they into?</label>
          <textarea
            placeholder="e.g. gardening, true crime podcasts, cooking Italian food, hiking, wine..."
            value={interestsText}
            onChange={(e) => setInterestsText(e.target.value)}
            rows={3}
            required
          />
        </div>

        <div className="input-group">
          <label>Budget</label>
          <div className="budget-grid">
            {BUDGETS.map((b) => (
              <button
                type="button"
                key={b.id}
                className={`btn-toggle ${budget === b.id ? 'active' : ''}`}
                onClick={() => setBudget(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-block btn-lg"
          disabled={!canSearch()}
          style={{ marginTop: 'var(--space-lg)' }}
        >
          Find Gifts 🪄
        </button>
      </form>
    </div>
  );
}
