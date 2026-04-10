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

const INTERESTS = [
  { id: 'sport', emoji: '⚽', label: 'Sport' },
  { id: 'art', emoji: '🎨', label: 'Art & Craft' },
  { id: 'books', emoji: '📚', label: 'Books' },
  { id: 'gaming', emoji: '🎮', label: 'Gaming' },
  { id: 'outdoors', emoji: '🌿', label: 'Outdoors' },
  { id: 'music', emoji: '🎵', label: 'Music' },
  { id: 'science', emoji: '🔬', label: 'Science' },
  { id: 'puzzles', emoji: '🧩', label: 'Puzzles' },
  { id: 'dinosaurs', emoji: '🦕', label: 'Dinosaurs' },
  { id: 'space', emoji: '🚀', label: 'Space' },
  { id: 'animals', emoji: '🐾', label: 'Animals' },
  { id: 'cooking', emoji: '🍳', label: 'Cooking' },
  { id: 'dance', emoji: '💃', label: 'Dance' },
  { id: 'swimming', emoji: '🏊', label: 'Swimming' },
  { id: 'drama', emoji: '🎭', label: 'Drama' },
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
  const [step, setStep] = useState(1);
  const [family, setFamily] = useState(null);

  // Form state
  const [selectedChild, setSelectedChild] = useState(null);
  const [recipientName, setRecipientName] = useState('');
  const [recipientAge, setRecipientAge] = useState('');
  const [occasion, setOccasion] = useState('');
  const [interests, setInterests] = useState([]);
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

  function toggleInterest(id) {
    setInterests((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  }

  function selectChild(child) {
    setSelectedChild(child);
    setRecipientName(child.name);
    setRecipientAge(child.age || '');
  }

  function canProceed() {
    if (step === 1) return (recipientName && occasion);
    if (step === 2) return interests.length > 0;
    if (step === 3) return !!budget;
    return false;
  }

  async function handleSearch() {
    setStep(4);
    setError('');

    try {
      const res = await fetch('/api/gifts/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          recipientName,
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
      setStep(3);
    }
  }

  // Step 4: Loading
  if (step === 4) {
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
      {/* Progress */}
      <div className="progress-bar">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`progress-dot ${s === step ? 'active' : ''} ${s < step ? 'completed' : ''}`}
          />
        ))}
      </div>

      {error && <div className="error-banner">{error}</div>}

      {/* Step 1: Who's the gift for? */}
      {step === 1 && (
        <div style={{ animation: 'slideIn 0.3s ease-out' }}>
          <h2>Who's the gift for?</h2>
          <p className="onboarding-subtitle">
            Tell us a little about the lucky recipient.
          </p>

          {/* Child selector if family exists */}
          {family?.children?.length > 0 && (
            <div style={{ marginBottom: 'var(--space-lg)' }}>
              <div className="child-pills">
                {family.children.map((child) => (
                  <button
                    key={child.id || child.name}
                    className={`child-pill ${selectedChild?.name === child.name ? 'active' : ''}`}
                    onClick={() => selectChild(child)}
                  >
                    {child.name}
                  </button>
                ))}
                <button
                  className={`child-pill ${selectedChild === 'other' ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedChild('other');
                    setRecipientName('');
                    setRecipientAge('');
                  }}
                >
                  Someone else
                </button>
              </div>
            </div>
          )}

          {/* Name & age */}
          {(!family?.children?.length || selectedChild === 'other') && (
            <>
              <div className="input-group">
                <label>Their name</label>
                <input
                  type="text"
                  placeholder="e.g. Ella"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                />
              </div>
              <div className="input-group">
                <label>Their age</label>
                <input
                  type="number"
                  placeholder="e.g. 8"
                  min="1"
                  max="18"
                  value={recipientAge}
                  onChange={(e) => setRecipientAge(e.target.value)}
                />
              </div>
            </>
          )}

          {/* Occasion */}
          <div className="input-group">
            <label>What's the occasion?</label>
            <div className="occasion-grid">
              {OCCASIONS.map((o) => (
                <button
                  key={o.id}
                  className={`btn-toggle ${occasion === o.id ? 'active' : ''}`}
                  onClick={() => setOccasion(o.id)}
                >
                  {o.emoji} {o.label}
                </button>
              ))}
            </div>
          </div>

          <button
            className="btn btn-primary btn-block btn-lg"
            disabled={!canProceed()}
            onClick={() => setStep(2)}
          >
            Next
          </button>
        </div>
      )}

      {/* Step 2: Interests */}
      {step === 2 && (
        <div style={{ animation: 'slideIn 0.3s ease-out' }}>
          <h2>What are they into?</h2>
          <p className="onboarding-subtitle">
            Pick as many as you like — it helps us find better gifts.
          </p>

          <div className="interest-grid">
            {INTERESTS.map((i) => (
              <button
                key={i.id}
                className={`btn-toggle ${interests.includes(i.id) ? 'active' : ''}`}
                onClick={() => toggleInterest(i.id)}
              >
                {i.emoji} {i.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-sm)', marginTop: 'var(--space-xl)' }}>
            <button className="btn btn-ghost" onClick={() => setStep(1)}>
              Back
            </button>
            <button
              className="btn btn-primary btn-block btn-lg"
              disabled={!canProceed()}
              onClick={() => setStep(3)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Budget */}
      {step === 3 && (
        <div style={{ animation: 'slideIn 0.3s ease-out' }}>
          <h2>What's the budget?</h2>
          <p className="onboarding-subtitle">
            We'll find the best gifts in your price range.
          </p>

          <div className="budget-grid">
            {BUDGETS.map((b) => (
              <button
                key={b.id}
                className={`btn-toggle ${budget === b.id ? 'active' : ''}`}
                onClick={() => setBudget(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-sm)', marginTop: 'var(--space-xl)' }}>
            <button className="btn btn-ghost" onClick={() => setStep(2)}>
              Back
            </button>
            <button
              className="btn btn-primary btn-block btn-lg"
              disabled={!canProceed()}
              onClick={handleSearch}
            >
              Find Gifts 🪄
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
