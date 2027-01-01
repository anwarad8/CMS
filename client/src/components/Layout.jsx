import { Outlet, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import Navbar from './Navbar.jsx'

/*
 * Shared page frame: header navigation on top, routed page below.
 * Every page renders inside <Outlet />, so pages never repeat the navbar.
 *
 * The navbar shows the signed-in user and a Log out button, read from
 * AuthContext (Dani's PR #1). Layout only reads that state; it adds no
 * authentication logic of its own.
 */
export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const navbarUser = user
    ? {
        fullName: user.name,
        rawRole: user.role,
        role:
          user.role === 'technician'
            ? 'Worker'
            : user.role.charAt(0).toUpperCase() + user.role.slice(1),
      }
    : null;

  function handleLogout() {
    logout()
    toast.success('You have been logged out.')
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to main content
      </a>
      <Navbar user={navbarUser} onLogout={handleLogout} />
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  )
}
