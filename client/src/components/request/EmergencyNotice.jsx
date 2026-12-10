/**
 * SRS NFR-12.12: the New Request screen must say CMS is not for emergencies
 * and must not promise a repair time.
 */
export function EmergencyNotice() {
  return (
    <div
      role="note"
      className="mb-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-950"
    >
      <p className="font-semibold">CMS is not for emergencies.</p>
      <p>
        If anyone is in danger (fire, flooding, risk of electric shock, or injury), tell the
        campus security office or your dormitory proctor right away, by phone or in person. CMS
        cannot promise a repair time.
      </p>
    </div>
  );
}
