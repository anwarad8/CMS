import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import { EmergencyNotice } from '../components/request/EmergencyNotice'
import { RequestForm } from '../components/request/RequestForm'
import { RequestSummary } from '../components/request/RequestSummary'
import { createRequest } from '../api/requestsApi'
import { useAuth } from '../context/AuthContext'
import { getDefaultRouteForRole } from '../utils/roleRoutes'

/*
 * New Request screen (SRS Figure 3.9).
 *
 * T-12 submits validated form data to the API and shows the server-generated
 * request ID. The API client attaches the stored Bearer token.
 */
export default function RequestPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [submittedRequest, setSubmittedRequest] = useState(null)
  const [formVersion, setFormVersion] = useState(0)

  useEffect(() => {
    document.title = 'New Request | Campus Maintenance System'
  }, [])

  async function handleValidSubmit(values) {
    const request = await createRequest(values)
    setSubmittedRequest({ values, requestId: request.requestId })
  }

  function handleCancel() {
    navigate(getDefaultRouteForRole(user?.role))
  }

  function handleNewRequest() {
    setFormVersion((version) => version + 1)
    setSubmittedRequest(null)
  }

  return (
    <>
      <PageHeader title="New Request" />
      <EmergencyNotice />

      {submittedRequest ? (
        <RequestSummary
          values={submittedRequest.values}
          requestId={submittedRequest.requestId}
          onNewRequest={handleNewRequest}
        />
      ) : (
        <RequestForm
          key={formVersion}
          onValidSubmit={handleValidSubmit}
          onCancel={handleCancel}
        />
      )}
    </>
  )
}
