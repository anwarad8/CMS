import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import ComingSoon from '../components/ComingSoon.jsx'

/*
 * My Requests screen (SRS Figure 3.10).
 * Request history and details are deferred (not in Sprint 1), so this page
 * only reserves the route and the "+ New request" action from the mock-up.
 */
export default function MyRequests() {
  return (
    <>
      <PageHeader
        title="My Requests"
        action={
          <Link to="/new-request" className="btn-primary">
            + New request
          </Link>
        }
      />
      <ComingSoon task="deferred">
        The list of your requests (ID, title, category, location, status, submitted date) is
        planned for a later sprint.
      </ComingSoon>
    </>
  )
}