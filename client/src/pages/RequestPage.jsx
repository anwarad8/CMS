import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import { EmergencyNotice } from '../components/request/EmergencyNotice'
import { RequestForm } from '../components/request/RequestForm'
import { RequestSummary } from '../components/request/RequestSummary'
import { useAuth } from '../context/AuthContext'
import { getDefaultRouteForRole } from '../utils/roleRoutes'

/*
 * New Request screen (SRS Figure 3.9).
 *
 * T-06 (this task): the form UI and client-side validation only.
 * A valid form shows a local preview; nothing is sent to the backend.
 * T-12 replaces `handleValidSubmit` with the real API call (api/axios.js),
 * and replaces the preview with the confirmation that shows the request ID.
 */
export default function RequestPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [submittedValues, setSubmittedValues] = useState(null)
  const [formVersion, setFormVersion] = useState(0)
  const [startValues, setStartValues] = useState(undefined)

  useEffect(() => {
    document.title = 'New Request | Campus Maintenance System'
  }, [])

  function handleValidSubmit(values) {
    // Placeholder only: no API call here (T-12).
    setSubmittedValues(values)
  }

  function handleCancel() {
    navigate(getDefaultRouteForRole(user?.role))
  }

  function handleEdit() {
    setStartValues({ ...submittedValues, photo: undefined })
    setFormVersion((version) => version + 1)
    setSubmittedValues(null)
  }

  function handleNewRequest() {
    setStartValues(undefined)
    setFormVersion((version) => version + 1)
    setSubmittedValues(null)
  }

  return (
    <>
      <PageHeader title="New Request" />
      <EmergencyNotice />

      {submittedValues ? (
        <RequestSummary
          values={submittedValues}
          onEdit={handleEdit}
          onNewRequest={handleNewRequest}
        />
      ) : (
        <RequestForm
          key={formVersion}
          initialValues={startValues}
          onValidSubmit={handleValidSubmit}
          onCancel={handleCancel}
        />
      )}
    </>
  )
}
