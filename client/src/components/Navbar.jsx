import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { getDefaultRouteForRole, getNavLinksForRole } from '../utils/roleRoutes';

const linkClass = ({ isActive }) =>
  [
    'rounded px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-white/15',
    isActive ? 'bg-white/20 underline underline-offset-4' : '',
  ].join(' ');

/**
 * Role-aware application navbar.
 * Renders only links permitted for `user.rawRole` (or guest links when logged out).
 */
export default function Navbar({ user = null, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  const navLinks = getNavLinksForRole(user?.rawRole);
  const homePath = user?.rawRole ? getDefaultRouteForRole(user.rawRole) : '/';

  return (
    <header className="relative bg-brand text-white">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6"
      >
        <Link to={homePath} onClick={closeMenu} className="text-lg font-bold sm:text-xl">
          Campus Maintenance System
        </Link>

        <button
          type="button"
          className="rounded p-2 hover:bg-white/15 lg:hidden"
          aria-expanded={menuOpen}
          aria-controls="primary-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="h-6 w-6"
            aria-hidden="true"
          >
            {menuOpen ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>

        <div
          id="primary-menu"
          className={[
            menuOpen ? 'flex' : 'hidden',
            'absolute left-0 right-0 top-[3.5rem] z-40 flex-col gap-1 bg-brand px-4 pb-4 pt-2 shadow-md',
            'lg:static lg:flex lg:flex-row lg:items-center lg:gap-2 lg:bg-transparent lg:p-0 lg:shadow-none',
          ].join(' ')}
        >
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/admin' || item.to === '/technician'}
              onClick={closeMenu}
              className={linkClass}
            >
              {item.label}
            </NavLink>
          ))}

          {user ? (
            <div className="flex flex-col gap-1 lg:ml-4 lg:flex-row lg:items-center lg:gap-3">
              <span className="px-3 py-1 text-sm text-white/90 lg:px-0">
                {user.fullName} ({user.role})
              </span>
              <button
                type="button"
                className="rounded px-3 py-2 text-left text-sm font-medium hover:bg-white/15"
                onClick={() => {
                  closeMenu();
                  onLogout?.();
                }}
              >
                Log out
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-1 lg:flex-row lg:items-center lg:gap-2">
              <NavLink to="/login" onClick={closeMenu} className={linkClass}>
                Log in
              </NavLink>
              <NavLink to="/register" onClick={closeMenu} className={linkClass}>
                Register
              </NavLink>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
