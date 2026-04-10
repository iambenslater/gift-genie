import { useState, useEffect, createContext } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Header from './components/Header';
import Landing from './pages/Landing';
import Onboarding from './pages/Onboarding';
import Results from './pages/Results';
import SavedGifts from './pages/SavedGifts';
import Share from './pages/Share';

export const AuthContext = createContext(null);

function getCookie(name) {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? match[2] : null;
}

function parseJwt(token) {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch {
    return null;
  }
}

function ProtectedRoute({ children, user }) {
  if (!user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchResults, setSearchResults] = useState(null);

  useEffect(() => {
    const token = getCookie('gj_token');
    if (token) {
      const payload = parseJwt(token);
      if (payload && payload.exp * 1000 > Date.now()) {
        setUser(payload);
      }
    }
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, setUser, searchResults, setSearchResults }}>
      <div className="page">
        {user && <Header />}
        <Routes>
          <Route path="/" element={user ? <Navigate to="/onboarding" replace /> : <Landing />} />
          <Route
            path="/onboarding"
            element={
              <ProtectedRoute user={user}>
                <Onboarding />
              </ProtectedRoute>
            }
          />
          <Route
            path="/results"
            element={
              <ProtectedRoute user={user}>
                <Results />
              </ProtectedRoute>
            }
          />
          <Route
            path="/saved"
            element={
              <ProtectedRoute user={user}>
                <SavedGifts />
              </ProtectedRoute>
            }
          />
          <Route path="/share/:token" element={<Share />} />
        </Routes>
      </div>
    </AuthContext.Provider>
  );
}
