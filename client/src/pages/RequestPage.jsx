import PageHeader from '../components/PageHeader.jsx'
import ComingSoon from '../components/ComingSoon.jsx'

/*
 * New Request screen (SRS Figure 3.9).
 * T-06 builds the form with category and location inputs.
 * T-12 connects it to the API and shows the generated request ID.
 */
export default function RequestPage() {
  return (
    <>
      <PageHeader title="New Request" />
      <ComingSoon task="T-06 / T-12">
        The maintenance request form goes here. Field list still needs team confirmation
        (see the SRS and API contract differences).
      </ComingSoon>
    </>
  )
}