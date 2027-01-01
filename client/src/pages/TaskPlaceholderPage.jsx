import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import ComingSoon from '../components/ComingSoon.jsx';
import PageHeader from '../components/PageHeader.jsx';

/**
 * Routed frame placeholder for Anwar's Sprint 3 task screens (`S3-07`).
 */
export default function TaskPlaceholderPage({
  title,
  task = 'S3-07',
  description,
  backTo = '/admin',
  backLabel = 'Back to dashboard',
}) {
  useEffect(() => {
    document.title = `${title} | Campus Maintenance System`;
  }, [title]);

  return (
    <>
      <PageHeader
        title={title}
        action={
          <Link to={backTo} className="btn-secondary">
            {backLabel}
          </Link>
        }
      />

      <ComingSoon task={task}>{description}</ComingSoon>
    </>
  );
}
