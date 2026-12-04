import { useMemo, useState } from 'react';
import { FolderOpen, Plus, Search, Trash2 } from 'lucide-react';
import type { ResolutionCase } from '../types';

interface CaseLedgerProps {
  cases: ResolutionCase[];
  activeCaseId: string | null;
  onOpenCase: (item: ResolutionCase) => void;
  onDeleteCase: (id: string) => void;
  onNewCase: () => void;
}

export function CaseLedger({
  cases,
  activeCaseId,
  onOpenCase,
  onDeleteCase,
  onNewCase,
}: CaseLedgerProps) {
  const [query, setQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('All');

  const departments = useMemo(() => {
    const set = new Set(cases.map((c) => c.input.department));
    return ['All', ...Array.from(set)];
  }, [cases]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((c) => {
      if (deptFilter !== 'All' && c.input.department !== deptFilter) return false;
      if (!q) return true;
      const title = c.identified?.title?.toLowerCase() || '';
      const desc = c.input.problemDescription.toLowerCase();
      return title.includes(q) || desc.includes(q);
    });
  }, [cases, query, deptFilter]);

  if (cases.length === 0) {
    return (
      <section className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <h2 className="text-base font-semibold text-slate-900">No Saved Resolution Cases Yet</h2>
        <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
          Run your first operational problem through the four ResolveAI agents to save a structured root-cause dossier and action plan here.
        </p>
        <button
          type="button"
          onClick={onNewCase}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Log First Problem
        </button>
      </section>
    );
  }

  return (
    <section className="bg-white border border-slate-200 rounded-xl">
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Operational Case Ledger</h1>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {cases.length} saved {cases.length === 1 ? 'case' : 'cases'} stored locally in this browser
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search cases..."
              className="h-9 pl-9 pr-3 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter cases by department"
            className="h-9 px-3 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="py-3 px-6 font-medium">Case Title</th>
              <th className="py-3 px-4 font-medium">Department</th>
              <th className="py-3 px-4 font-medium">Severity</th>
              <th className="py-3 px-4 font-medium text-right">Action Progress</th>
              <th className="py-3 px-4 font-medium text-right">Updated</th>
              <th className="py-3 px-6 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filtered.map((item) => {
              const totalSteps =
                item.actionPlan?.phases.reduce((acc, p) => acc + p.steps.length, 0) || 0;
              const doneSteps = item.completedStepIds.length;
              const isCurrent = item.id === activeCaseId;
              const sev = item.identified?.severity || 'Pending';

              return (
                <tr
                  key={item.id}
                  className={isCurrent ? 'bg-blue-50/40' : 'hover:bg-slate-50/70'}
                >
                  <td className="py-3.5 px-6">
                    <div className="font-medium text-slate-900">
                      {item.identified?.title || 'Untitled Operational Case'}
                    </div>
                    <div className="text-xs text-slate-500 line-clamp-1 max-w-md mt-0.5">
                      {item.input.problemDescription}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                    {item.input.department}
                  </td>
                  <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                    <span
                      className={
                        sev === 'Critical' || sev === 'High'
                          ? 'text-red-700 font-medium'
                          : sev === 'Medium'
                            ? 'text-amber-700 font-medium'
                            : 'text-slate-700'
                      }
                    >
                      {sev}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                    {totalSteps > 0 ? `${doneSteps}/${totalSteps} steps` : '—'}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                    {new Date(item.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-6 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCase(item)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        Open
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${item.identified?.title || 'case'}`}
                        onClick={() => onDeleteCase(item.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                  No cases match your current search or department filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
