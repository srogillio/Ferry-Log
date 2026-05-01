import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Navigation.css';

interface NavigationProps {
  shiftActive: boolean;
}

function Navigation({ shiftActive }: NavigationProps) {
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close dropdown on navigation
  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  const moreActive = ['/logs', '/shift-history', '/crew-templates'].includes(location.pathname);

  return (
    <nav className="navigation">
      <Link
        to="/shifts"
        className={location.pathname === '/shifts' ? 'nav-link active' : 'nav-link'}
        aria-label="Assign Shift"
      >
        <span aria-hidden="true">👷</span> Assign Shift
      </Link>
      {shiftActive ? (
        <Link
          to="/"
          className={location.pathname === '/' ? 'nav-link active' : 'nav-link'}
          aria-label="Log Trip"
        >
          <span aria-hidden="true">📝</span> Log Trip
        </Link>
      ) : (
        <button
          className="nav-link disabled"
          disabled
          aria-disabled="true"
          aria-describedby="shift-required-hint"
        >
          <span aria-hidden="true">📝</span> Log Trip
        </button>
      )}
      {shiftActive ? (
        <Link
          to="/notes"
          className={location.pathname === '/notes' ? 'nav-link active' : 'nav-link'}
          aria-label="Notes"
        >
          <span aria-hidden="true">🗒️</span> Notes
        </Link>
      ) : (
        <button
          className="nav-link disabled"
          disabled
          aria-disabled="true"
          aria-describedby="shift-required-hint"
        >
          <span aria-hidden="true">🗒️</span> Notes
        </button>
      )}
      {shiftActive ? (
        <Link
          to="/inspection"
          className={location.pathname === '/inspection' ? 'nav-link active' : 'nav-link'}
          aria-label="Inspection"
        >
          <span aria-hidden="true">🔍</span> Inspection
        </Link>
      ) : (
        <button
          className="nav-link disabled"
          disabled
          aria-disabled="true"
          aria-describedby="shift-required-hint"
        >
          <span aria-hidden="true">🔍</span> Inspection
        </button>
      )}
      <span id="shift-required-hint" className="sr-only">
        Assign a shift for today first to enable this action.
      </span>
      <div className="nav-more-container" ref={moreRef}>
        <button
          className={`nav-link nav-more-btn${moreActive ? ' active' : ''}`}
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
        >
          ⋯ More
        </button>
        {moreOpen && (
          <div className="nav-more-dropdown">
            <Link to="/logs" className={location.pathname === '/logs' ? 'nav-dropdown-link active' : 'nav-dropdown-link'} aria-label="View History">
              <span aria-hidden="true">📊</span> View History
            </Link>
            <Link to="/shift-history" className={location.pathname === '/shift-history' ? 'nav-dropdown-link active' : 'nav-dropdown-link'} aria-label="Shift History">
              <span aria-hidden="true">📋</span> Shift History
            </Link>
            <Link to="/crew-templates" className={location.pathname === '/crew-templates' ? 'nav-dropdown-link active' : 'nav-dropdown-link'} aria-label="Crew Templates">
              <span aria-hidden="true">👥</span> Crew Templates
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navigation;
