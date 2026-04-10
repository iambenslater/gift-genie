export default function CrossSell() {
  return (
    <a
      href="https://partygenie.geniejam.com"
      className="cross-sell"
      style={{ textDecoration: 'none', color: 'inherit' }}
    >
      <div className="cross-sell-emoji">🎈</div>
      <div className="cross-sell-text">
        <p>Planning the party too?</p>
        <span>Party Genie handles the whole thing</span>
      </div>
      <span className="btn btn-primary btn-sm">Check it out →</span>
    </a>
  );
}
