import { useMemo } from "react";
import { useWellDataPresence } from "../../hooks/useWellDataPresence";
import type { RecordCheck } from "../../hooks/useWellDataPresence";

function PresenceLabel({ value }: { value: RecordCheck }) {
  const labels: Record<RecordCheck["state"], string> = {
    "no-obvious-issues": "Recorded · no issues found",
    "needs-review": "Needs review",
    "not-recorded": "No record",
    loading: "Checking…",
    error: "Unavailable",
  };
  const styles: Record<RecordCheck["state"], string> = {
    "no-obvious-issues": "text-emerald-700",
    "needs-review": "text-amber-700",
    "not-recorded": "text-slate-500",
    loading: "text-slate-500",
    error: "text-amber-700",
  };
  const reason = "reason" in value ? value.reason : undefined;
  return (
    <span className={styles[value.state]} title={reason ?? "Preliminary data checks only; not a completion or approval status."}>
      {labels[value.state]}
      {reason && <span className="block text-[11px] text-slate-600">{reason}</span>}
    </span>
  );
}

/** Read-only status of records for the wells on the current Overview page. */
export function WellDataPresenceTable({ holeIds }: { holeIds: string[] }) {
  const uniqueIds = useMemo(() => [...new Set(holeIds)], [holeIds]);
  const getPresence = useWellDataPresence(uniqueIds);
  if (!uniqueIds.length) return null;
  return (
    <section className="mb-5 rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)] p-4 print:hidden">
      <h2 className="text-sm font-semibold text-[var(--color-ink)]">Field data records — current page</h2>
      <p className="mb-3 mt-1 text-xs text-[var(--color-ink-muted)]">Preliminary checks: existing records are checked for obvious gaps or errors. No status here means completed or validated.</p>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead><tr className="border-b border-[var(--color-rule)]">
            <th className="px-2 py-2">Borehole</th><th className="px-2 py-2">Caliper</th>
            <th className="px-2 py-2">Air lift</th><th className="px-2 py-2">Log Completion</th>
          </tr></thead>
          <tbody>{uniqueIds.map((id) => {
            const presence = getPresence(id);
            return <tr key={id} className="border-b border-[var(--color-rule)] last:border-0">
              <td className="px-2 py-2 font-medium">{id}</td>
              <td className="px-2 py-2"><PresenceLabel value={presence.caliper}/></td>
              <td className="px-2 py-2"><PresenceLabel value={presence.airlift}/></td>
              <td className="px-2 py-2"><PresenceLabel value={presence.logCompletion}/></td>
            </tr>;
          })}</tbody>
        </table>
      </div>
    </section>
  );
}

/** Same statuses for the applied well in the read-only Passport. */
export function WellDataPresenceForPassport({ holeId }: { holeId: string }) {
  const ids = useMemo(() => [holeId], [holeId]);
  const getPresence = useWellDataPresence(ids);
  const presence = getPresence(holeId);
  return (
    <section className="mb-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-slate-900">Field data records</h2>
      <p className="mb-3 text-xs text-slate-500">Read only · preliminary data checks, not completion or approval</p>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div><dt className="text-sm text-slate-600">Caliper</dt><dd className="mt-1 text-sm"><PresenceLabel value={presence.caliper}/></dd></div>
        <div><dt className="text-sm text-slate-600">Air lift</dt><dd className="mt-1 text-sm"><PresenceLabel value={presence.airlift}/></dd></div>
        <div><dt className="text-sm text-slate-600">Log Completion</dt><dd className="mt-1 text-sm"><PresenceLabel value={presence.logCompletion}/></dd></div>
      </dl>
    </section>
  );
}
