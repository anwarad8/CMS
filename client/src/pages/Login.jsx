import PageHeader from '../components/PageHeader.jsx'
import ComingSoon from '../components/ComingSoon.jsx'

/*
 * SRS Figure 3.8 shows Log in and Register side by side on one screen.
 * T-05 (Dani) builds the real forms and validation; T-11 connects them to the API.
 * This file only reserves the route and the two-card layout.
 */
export default function Login() {
  return (
    <>
      <PageHeader title="Log in" />
      <div className="grid gap-6 md:grid-cols-2">
        <section className="card" aria-labelledby="login-heading">
          <h2 id="login-heading" className="mb-4 text-lg font-bold">
            Log in
          </h2>
          <ComingSoon task="T-05">Email and password form goes here.</ComingSoon>
        </section>

        <section className="card" aria-labelledby="register-heading">
          <h2 id="register-heading" className="mb-4 text-lg font-bold">
            New here? Register (Student / Staff)
          </h2>
          <ComingSoon task="T-05">Registration form goes here.</ComingSoon>
        </section>
      </div>
    </>
  )
}