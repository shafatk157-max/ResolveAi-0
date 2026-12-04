import { ArrowRight, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { PROBLEM_PRESETS } from '../data/presets';
import type {
  DepartmentOption,
  OutputLanguage,
  ProblemInput,
  UrgencyLevel,
} from '../types';

const DEPARTMENTS: DepartmentOption[] = [
  'Operations & Supply Chain',
  'Customer Support & Service',
  'Sales & Revenue Ops',
  'Finance & Accounting',
  'Human Resources & People',
  'IT & Engineering Ops',
  'Manufacturing & Quality',
  'General Management',
];

const URGENCIES: UrgencyLevel[] = [
  'Critical (Immediate)',
  'High (This Week)',
  'Medium (This Month)',
  'Low (Strategic)',
];

const LANGUAGES: OutputLanguage[] = ['Auto (Match Input)', 'English', 'Roman Urdu'];

interface ProblemIntakeProps {
  input: ProblemInput;
  onChange: (next: ProblemInput) => void;
  onSubmit: () => void;
  onReset: () => void;
  isRunning: boolean;
  hasResults: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function ProblemIntake({
  input,
  onChange,
  onSubmit,
  onReset,
  isRunning,
  hasResults,
  collapsed,
  onToggleCollapse,
}: ProblemIntakeProps) {
  const canSubmit = input.problemDescription.trim().length >= 10 && !isRunning;

  return (
    <section className="bg-white border border-slate-200 rounded-xl">
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-200">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 tracking-tight text-balance">
            Operational Problem Intake
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Describe any business bottleneck in English or Roman Urdu to launch all four AI agents.
          </p>
        </div>

        {hasResults && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {collapsed ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Edit Problem Brief
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Collapse Brief
              </>
            )}
          </button>
        )}
      </div>

      {collapsed ? (
        <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-sm">
          <div className="min-w-0 flex-1">
            <p className="text-slate-700 line-clamp-2">{input.problemDescription}</p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1.5">
              <span>{input.department}</span>
              <span aria-hidden="true">·</span>
              <span>{input.urgency}</span>
              {input.constraints.trim() && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-md">{input.constraints}</span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={onSubmit}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Re-run Analysis
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) onSubmit();
          }}
          className="p-6 space-y-6"
        >
          {!hasResults && (
            <div>
              <div className="text-xs font-medium text-slate-500 mb-2.5">
                Quick Business Scenarios
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {PROBLEM_PRESETS.map((preset) => {
                  const isActive =
                    input.problemDescription.trim() === preset.input.problemDescription.trim();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isRunning}
                      onClick={() => onChange({ ...preset.input })}
                      className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                        isActive
                          ? 'border-blue-600 bg-blue-50/40'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900 leading-snug">
                        {preset.label}
                      </div>
                      <div className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {preset.summary}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="problem-description"
              className="block text-sm font-medium text-slate-900 mb-1.5"
            >
              What operational problem is your business facing?
            </label>
            <textarea
              id="problem-description"
              rows={4}
              value={input.problemDescription}
              disabled={isRunning}
              onChange={(e) =>
                onChange({ ...input, problemDescription: e.target.value })
              }
              placeholder="Example: Daily dispatch orders are missing courier cutoffs because warehouse pickers spend too long locating items and stock levels in our sheet don't match actual shelves..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 disabled:bg-slate-50"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="department-select"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Department / Function
              </label>
              <select
                id="department-select"
                value={input.department}
                disabled={isRunning}
                onChange={(e) =>
                  onChange({
                    ...input,
                    department: e.target.value as DepartmentOption,
                  })
                }
                className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="urgency-select"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Urgency Horizon
              </label>
              <select
                id="urgency-select"
                value={input.urgency}
                disabled={isRunning}
                onChange={(e) =>
                  onChange({
                    ...input,
                    urgency: e.target.value as UrgencyLevel,
                  })
                }
                className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {URGENCIES.map((urg) => (
                  <option key={urg} value={urg}>
                    {urg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="language-select"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Response Language
              </label>
              <select
                id="language-select"
                value={input.language}
                disabled={isRunning}
                onChange={(e) =>
                  onChange({
                    ...input,
                    language: e.target.value as OutputLanguage,
                  })
                }
                className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="constraints-input"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Operational Constraints & Resources (Optional)
            </label>
            <input
              id="constraints-input"
              type="text"
              value={input.constraints}
              disabled={isRunning}
              onChange={(e) => onChange({ ...input, constraints: e.target.value })}
              placeholder="Example: Budget capped at $3,000, team of 8 people, cannot replace existing ERP this quarter"
              className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Runs Problem Identifier, Root Cause Analyzer, Solution Generator, and Action Planner in sequence.
            </p>
            <div className="flex items-center gap-3 shrink-0">
              {input.problemDescription.trim().length > 0 && (
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={onReset}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isRunning ? 'Running Agents...' : 'Run 4-Agent Resolution'}
                {!isRunning && <ArrowRight className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
