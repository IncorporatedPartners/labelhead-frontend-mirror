import React from 'react';
import type { LegacyScore } from '../../types/legacy';

interface LegacyScoreHistoryProps {
  scores: LegacyScore[];
}

export const LegacyScoreHistory: React.FC<LegacyScoreHistoryProps> = ({ scores }) => {
  const visible = scores.slice(-4);

  return (
    <div className="w-full">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-border-subtle">
            <th className="pb-2 text-left text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
              Cycle
            </th>
            <th className="pb-2 text-right text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
              Score
            </th>
          </tr>
        </thead>
        <tbody>
          {visible.length === 0 ? (
            <tr>
              <td colSpan={2} className="pt-3 text-[12px] text-text-muted">
                No cycles scored yet.
              </td>
            </tr>
          ) : (
            visible.map((s) => (
              <tr key={s.cycle_number} className="border-b border-border-subtle last:border-0">
                <td className="py-2.5 text-[13px] text-text-secondary">
                  {s.cycle_number}
                </td>
                <td
                  className="py-2.5 text-right text-[13px] font-[600] text-text-heading"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {s.normalized_score.toFixed(2)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};
