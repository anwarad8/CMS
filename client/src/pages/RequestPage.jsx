import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { EmergencyNotice } from '../components/request/EmergencyNotice';
import { MockModeBanner } from '../components/request/MockModeBanner';
import { RequestForm } from '../components/request/RequestForm';
import { RequestSummary } from '../components/request/RequestSummary';
import { createRequest } from '../api/requestsApi';
import { useAuth } from '../context/AuthContext';
import { getDefaultRouteForRole } from '../utils/roleRoutes';

/*
 * New Request screen (SRS Figure 3.9).
 *
 * Submits validated form data (and optional photo via multipart/form-data) to
 * the API and shows the server-generated request ID and confirmation summary.
 */
export default function RequestPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [submittedRequest, setSubmittedRequest] = useState(null);
  const [formVersion, setFormVersion] = useState(0);

  useEffect(() => {
    document.title = 'New Request | Campus Maintenance System';
  }, []);

  async function handleValidSubmit(values) {
    const request = await createRequest(values);
    setSubmittedRequest({ values, request, requestId: request.requestId });
  }

  function handleCancel() {
    navigate(getDefaultRouteForRole(user?.role));
  }

  function handleNewRequest() {
    setFormVersion((version) => version + 1);
    setSubmittedRequest(null);
  }

  return (
    <>
      <PageHeader title="New Request" />
      <MockModeBanner
        feature="upload"
        label="Using mock request creation & photo upload (switch VITE_USE_MOCK_UPLOAD=false when ready)."
      />
      <EmergencyNotice />

      {submittedRequest ? (
        <RequestSummary
          values={submittedRequest.values}
          request={submittedRequest.request}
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
  );
}
