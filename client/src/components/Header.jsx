import { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import { AuthContext } from '../App';

export default function Header() {
  const { user } = useContext(AuthContext);

  return (
    <header className="app-header">
      <div className="header-inner">
        <NavLink to="/" className="header-brand">
          🎁 Gift Genie
        </NavLink>

        <nav className="header-nav">
          {user && (
            <>
              <NavLink to="/results">Results</NavLink>
              <NavLink to="/saved">Saved</NavLink>
            </>
          )}
          <a href="https://my.geniejam.com" className="hub-link">
            My Genie Jam Hub
          </a>
        </nav>
      </div>
    </header>
  );
}
