import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import RequestPage from './pages/RequestPage.jsx'
import MyRequests from './pages/MyRequests.jsx'
import NotFound from './pages/NotFound.jsx'

/*
 * Route paths follow the URLs shown in the SRS mock-ups:
 *   /log-in       (Figure 3.8)
 *   /new-request  (Figure 3.9)
 *   /my-requests  (Figure 3.10)
 *
 * No route is protected yet. A protected-route wrapper belongs to T-11
 * (token storage and protected route), not to this skeleton.
 */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="log-in" element={<Login />} />
        <Route path="new-request" element={<RequestPage />} />
        <Route path="my-requests" element={<MyRequests />} />
        <Route path="login" element={<Navigate to="/log-in" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}