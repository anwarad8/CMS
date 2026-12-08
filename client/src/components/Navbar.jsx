import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

/*
 * Navigation items for the Student / Staff role (SRS Figures 3.9 and 3.10).
 * Admin and Worker navigation (Figures 3.11 to 3.13) are not part of Sprint 1.
 */
const NAV_LINKS = [
  { to: '/my-requests', label: 'My Requests' },
  { to: '/new-request', label: 'New Request' },
]

const linkClass = ({ isActive }) =>
  [
    'rounded px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-white/15',
    isActive ? 'bg-white/20 underline underline-offset-4' : '',
  ].join(' ')

/*
 * `user` is a placeholder for the logged-in user, for example
 * { fullName: 'Abebe K.', role: 'Student' }. Authentication does not exist
 * yet (T-11), so Layout passes nothing and the Log in link is shown.
 * `onLogout` is likewise wired by T-11.
 */
export default function Navbar({ user = null, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="relative bg-brand text-white">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6"
      >
        <Link to="/" onClick={closeMenu} className="text-lg font-bold sm:text-xl">
          Campus Maintenance System
        </Link>

        <button
          type="button"
          className="rounded p-2 hover:bg-white/15 md:hidden"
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
            'md:static md:flex md:flex-row md:items-center md:gap-2 md:bg-transparent md:p-0 md:shadow-none',
          ].join(' ')}
        >
          {NAV_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} onClick={closeMenu} className={linkClass}>
              {item.label}
            </NavLink>
          ))}

          {user ? (
            <div className="flex flex-col gap-1 md:ml-4 md:flex-row md:items-center md:gap-3">
              <button
                type="button"
                className="rounded px-3 py-2 text-left text-sm font-medium hover:bg-white/15"
                onClick={() => {
                  closeMenu()
                  onLogout?.()
                }}
              >
                Log out
              </button>
              <span className="px-3 text-sm md:px-0">
                {user.fullName} ({user.role})
              </span>
            </div>
          ) : (
            <NavLink to="/log-in" onClick={closeMenu} className={linkClass}>
              Log in
            </NavLink>
          )}
        </div>
      </nav>
    </header>
  )
}