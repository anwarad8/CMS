import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'

/*
 * "Home / Log in" entry point from SRS Figure 3.7.
 * Role-based redirection after login (FR3) is added with authentication (T-11).
 */
export default function Home() {
  return (
    <>
      <PageHeader title="Welcome" />
      <p className="max-w-2xl text-muted">
        Report a maintenance problem on campus and follow its progress. Log in with your
        institutional account to continue.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/log-in" className="btn-primary">
          Log in
        </Link>
        <Link to="/new-request" className="btn-secondary">
          New request
        </Link>
      </div>
    </>
  )
}