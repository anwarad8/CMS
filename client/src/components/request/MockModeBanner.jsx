import { useId, useState } from 'react';
import {
  MOCK_SCENARIOS,
  getMockScenario,
  isMockEnabled,
  setMockScenario,
} from '../../config/apiConfig';

/**
 * Visible development-only banner shown whenever a feature is running against
 * mock data, with a scenario selector to verify edge states without touching code.
 */
export function MockModeBanner({ feature, label, onScenarioChange }) {
  const selectId = useId();
  const [scenario, setScenario] = useState(() => getMockScenario(feature));

  if (!import.meta.env?.DEV || !isMockEnabled(feature)) {
    return null;
  }

  const options = MOCK_SCENARIOS[feature] || [];

  function handleChange(event) {
    const next = event.target.value;
    setScenario(next);
    setMockScenario(feature, next);
    onScenarioChange?.(next);
  }

  return (
    <div
      role="region"
      aria-label="Mock data controls"
      className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded bg-amber-200 px-2 py-0.5 font-bold uppercase tracking-wide text-amber-950">
          Mock data
        </span>
        <span>
          {label || `Using mock ${feature} service while backend endpoint is pending.`}
        </span>
      </div>

      {options.length > 0 && (
        <div className="flex items-center gap-2">
          <label htmlFor={selectId} className="font-medium text-amber-950">
            Test state:
          </label>
          <select
            id={selectId}
            value={scenario}
            onChange={handleChange}
            className="rounded border border-amber-400 bg-white px-2.5 py-1 text-xs font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
