import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FolderKanban,
  Layers,
  Menu,
  Plus,
  Printer,
  X,
} from 'lucide-react';
import { AgentViews } from './components/AgentViews';
import { CaseLedger } from './components/CaseLedger';
import { PipelineTracker } from './components/PipelineTracker';
import { ProblemIntake } from './components/ProblemIntake';
import type {
  ActionPlannerResult,
  AgentStageId,
  AgentStageStatus,
  ProblemIdentifierResult,
  ProblemInput,
  ResolutionCase,
  RootCauseAnalyzerResult,
  SolutionGeneratorResult,
  SolutionOption,
} from './types';
import { buildMarkdownReport, downloadMarkdownReport } from './utils/exportReport';

const STORAGE_KEY = 'resolveai_cases_v1';

const DEFAULT_INPUT: ProblemInput = {
  problemDescription: '',
  department: 'Operations & Supply Chain',
  urgency: 'High (This Week)',
  constraints: '',
  language: 'Auto (Match Input)',
};

const INITIAL_STATUSES: Record<AgentStageId, AgentStageStatus> = {
  identify: 'idle',
  analyze: 'idle',
  solutions: 'idle',
  plan: 'idle',
};

function loadCasesFromStorage(): ResolutionCase[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ResolutionCase[]) : [];
  } catch {
    return [];
  }
}

async function postAgent<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data?.error === 'string' && data.error.trim()
        ? data.error
        : `Request failed with status ${response.status}`,
    );
  }
  return data as T;
}

export default function App() {
  const [cases, setCases] = useState<ResolutionCase[]>(() => loadCasesFromStorage());
  const [activeView, setActiveView] = useState<'studio' | 'ledger'>('studio');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [input, setInput] = useState<ProblemInput>(DEFAULT_INPUT);
  const [intakeCollapsed, setIntakeCollapsed] = useState(false);

  const [identified, setIdentified] = useState<ProblemIdentifierResult | undefined>();
  const [rootCause, setRootCause] = useState<RootCauseAnalyzerResult | undefined>();
  const [solutions, setSolutions] = useState<SolutionGeneratorResult | undefined>();
  const [selectedSolutionId, setSelectedSolutionId] = useState<string | undefined>();
  const [actionPlan, setActionPlan] = useState<ActionPlannerResult | undefined>();
  const [completedStepIds, setCompletedStepIds] = useState<string[]>([]);

  const [statuses, setStatuses] = useState<Record<AgentStageId, AgentStageStatus>>(INITIAL_STATUSES);
  const [errors, setErrors] = useState<Partial<Record<AgentStageId, string>>>({});
  const [activeStage, setActiveStage] = useState<AgentStageId | 'all'>('all');
  const [isPlanningSolution, setIsPlanningSolution] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);

  const runTokenRef = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [cases]);

  const isRunning =
    statuses.identify === 'running' ||
    statuses.analyze === 'running' ||
    statuses.solutions === 'running' ||
    statuses.plan === 'running';

  const hasAnyOutput =
    Boolean(identified || rootCause || solutions || actionPlan) ||
    isRunning ||
    Object.values(statuses).some((s) => s === 'error');

  function upsertCase(patch: Partial<ResolutionCase> & { id: string; input: ProblemInput }) {
    const now = new Date().toISOString();
    setCases((prev) => {
      const idx = prev.findIndex((c) => c.id === patch.id);
      if (idx === -1) {
        const created: ResolutionCase = {
          id: patch.id,
          createdAt: now,
          updatedAt: now,
          input: patch.input,
          identified: patch.identified,
          rootCause: patch.rootCause,
          solutions: patch.solutions,
          selectedSolutionId: patch.selectedSolutionId,
          actionPlan: patch.actionPlan,
          completedStepIds: patch.completedStepIds ?? [],
        };
        return [created, ...prev];
      }
      const existing = prev[idx];
      const updated: ResolutionCase = {
        ...existing,
        ...patch,
        updatedAt: now,
      };
      const copy = [...prev];
      copy[idx] = updated;
      return copy;
    });
  }

  function handleNewCase() {
    runTokenRef.current += 1;
    setActiveView('studio');
    setActiveCaseId(null);
    setInput(DEFAULT_INPUT);
    setIdentified(undefined);
    setRootCause(undefined);
    setSolutions(undefined);
    setSelectedSolutionId(undefined);
    setActionPlan(undefined);
    setCompletedStepIds([]);
    setStatuses(INITIAL_STATUSES);
    setErrors({});
    setActiveStage('all');
    setIntakeCollapsed(false);
    setSidebarOpen(false);
  }

  function handleOpenCase(item: ResolutionCase) {
    runTokenRef.current += 1;
    setActiveView('studio');
    setActiveCaseId(item.id);
    setInput(item.input);
    setIdentified(item.identified);
    setRootCause(item.rootCause);
    setSolutions(item.solutions);
    setSelectedSolutionId(item.selectedSolutionId);
    setActionPlan(item.actionPlan);
    setCompletedStepIds(item.completedStepIds || []);
    setErrors({});
    setStatuses({
      identify: item.identified ? 'completed' : 'idle',
      analyze: item.rootCause ? 'completed' : 'idle',
      solutions: item.solutions ? 'completed' : 'idle',
      plan: item.actionPlan ? 'completed' : 'idle',
    });
    setActiveStage('all');
    setIntakeCollapsed(Boolean(item.identified));
    setSidebarOpen(false);
  }

  function handleDeleteCase(id: string) {
    setCases((prev) => prev.filter((c) => c.id !== id));
    if (activeCaseId === id) {
      handleNewCase();
    }
  }

  async function runPipeline(startFrom: AgentStageId = 'identify') {
    const token = ++runTokenRef.current;
    const caseId = activeCaseId ?? `case-${Date.now()}`;
    setActiveCaseId(caseId);
    setActiveView('studio');
    setActiveStage('all');
    setIntakeCollapsed(true);

    let curIdentified = startFrom === 'identify' ? undefined : identified;
    let curRootCause =
      startFrom === 'identify' || startFrom === 'analyze' ? undefined : rootCause;
    let curSolutions =
      startFrom === 'identify' || startFrom === 'analyze' || startFrom === 'solutions'
        ? undefined
        : solutions;
    let curSelectedId =
      startFrom === 'identify' || startFrom === 'analyze' || startFrom === 'solutions'
        ? undefined
        : selectedSolutionId;
    let curActionPlan = undefined;

    if (startFrom === 'identify') {
      setIdentified(undefined);
      setRootCause(undefined);
      setSolutions(undefined);
      setSelectedSolutionId(undefined);
      setActionPlan(undefined);
      setCompletedStepIds([]);
      setStatuses({ identify: 'running', analyze: 'idle', solutions: 'idle', plan: 'idle' });
    } else if (startFrom === 'analyze') {
      setRootCause(undefined);
      setSolutions(undefined);
      setSelectedSolutionId(undefined);
      setActionPlan(undefined);
      setCompletedStepIds([]);
      setStatuses({ identify: 'completed', analyze: 'running', solutions: 'idle', plan: 'idle' });
    } else if (startFrom === 'solutions') {
      setSolutions(undefined);
      setSelectedSolutionId(undefined);
      setActionPlan(undefined);
      setCompletedStepIds([]);
      setStatuses({
        identify: 'completed',
        analyze: 'completed',
        solutions: 'running',
        plan: 'idle',
      });
    } else {
      setActionPlan(undefined);
      setCompletedStepIds([]);
      setStatuses({
        identify: 'completed',
        analyze: 'completed',
        solutions: 'completed',
        plan: 'running',
      });
    }
    setErrors({});

    upsertCase({
      id: caseId,
      input,
      identified: curIdentified,
      rootCause: curRootCause,
      solutions: curSolutions,
      selectedSolutionId: curSelectedId,
      actionPlan: undefined,
      completedStepIds: [],
    });

    // Stage 1: Problem Identifier
    if (!curIdentified) {
      try {
        const res = await postAgent<ProblemIdentifierResult>('/api/agents/identify', input);
        if (runTokenRef.current !== token) return;
        curIdentified = res;
        setIdentified(res);
        setStatuses((prev) => ({ ...prev, identify: 'completed', analyze: 'running' }));
        upsertCase({ id: caseId, input, identified: res });
      } catch (err) {
        if (runTokenRef.current !== token) return;
        const msg = err instanceof Error ? err.message : 'Problem Identifier failed.';
        setErrors((prev) => ({ ...prev, identify: msg }));
        setStatuses((prev) => ({ ...prev, identify: 'error' }));
        return;
      }
    }

    // Stage 2: Root Cause Analyzer
    if (!curRootCause) {
      try {
        const res = await postAgent<RootCauseAnalyzerResult>('/api/agents/analyze', {
          input,
          identified: curIdentified,
        });
        if (runTokenRef.current !== token) return;
        curRootCause = res;
        setRootCause(res);
        setStatuses((prev) => ({ ...prev, analyze: 'completed', solutions: 'running' }));
        upsertCase({ id: caseId, input, identified: curIdentified, rootCause: res });
      } catch (err) {
        if (runTokenRef.current !== token) return;
        const msg = err instanceof Error ? err.message : 'Root Cause Analyzer failed.';
        setErrors((prev) => ({ ...prev, analyze: msg }));
        setStatuses((prev) => ({ ...prev, analyze: 'error' }));
        return;
      }
    }

    // Stage 3: Solution Generator
    if (!curSolutions) {
      try {
        const res = await postAgent<SolutionGeneratorResult>('/api/agents/solutions', {
          input,
          identified: curIdentified,
          rootCause: curRootCause,
        });
        if (runTokenRef.current !== token) return;
        curSolutions = res;
        curSelectedId = res.recommendedOptionId || res.options[0]?.id;
        setSolutions(res);
        setSelectedSolutionId(curSelectedId);
        setStatuses((prev) => ({ ...prev, solutions: 'completed', plan: 'running' }));
        upsertCase({
          id: caseId,
          input,
          identified: curIdentified,
          rootCause: curRootCause,
          solutions: res,
          selectedSolutionId: curSelectedId,
        });
      } catch (err) {
        if (runTokenRef.current !== token) return;
        const msg = err instanceof Error ? err.message : 'Solution Generator failed.';
        setErrors((prev) => ({ ...prev, solutions: msg }));
        setStatuses((prev) => ({ ...prev, solutions: 'error' }));
        return;
      }
    }

    // Stage 4: Action Planner
    const chosenSolution =
      curSolutions.options.find((o) => o.id === curSelectedId) || curSolutions.options[0];
    if (!chosenSolution) return;

    try {
      const res = await postAgent<ActionPlannerResult>('/api/agents/plan', {
        input,
        identified: curIdentified,
        rootCause: curRootCause,
        selectedSolution: chosenSolution,
      });
      if (runTokenRef.current !== token) return;
      curActionPlan = res;
      setActionPlan(res);
      setStatuses((prev) => ({ ...prev, plan: 'completed' }));
      upsertCase({
        id: caseId,
        input,
        identified: curIdentified,
        rootCause: curRootCause,
        solutions: curSolutions,
        selectedSolutionId: chosenSolution.id,
        actionPlan: curActionPlan,
        completedStepIds: [],
      });
    } catch (err) {
      if (runTokenRef.current !== token) return;
      const msg = err instanceof Error ? err.message : 'Action Planner failed.';
      setErrors((prev) => ({ ...prev, plan: msg }));
      setStatuses((prev) => ({ ...prev, plan: 'error' }));
    }
  }

  async function handleSelectSolutionForPlan(option: SolutionOption) {
    if (!identified || !rootCause || !solutions || !activeCaseId) return;
    if (option.id === selectedSolutionId && actionPlan) return;

    const token = ++runTokenRef.current;
    setIsPlanningSolution(true);
    setSelectedSolutionId(option.id);
    setActionPlan(undefined);
    setCompletedStepIds([]);
    setErrors((prev) => ({ ...prev, plan: undefined }));
    setStatuses((prev) => ({ ...prev, plan: 'running' }));

    try {
      const res = await postAgent<ActionPlannerResult>('/api/agents/plan', {
        input,
        identified,
        rootCause,
        selectedSolution: option,
      });
      if (runTokenRef.current !== token) return;
      setActionPlan(res);
      setStatuses((prev) => ({ ...prev, plan: 'completed' }));
      upsertCase({
        id: activeCaseId,
        input,
        identified,
        rootCause,
        solutions,
        selectedSolutionId: option.id,
        actionPlan: res,
        completedStepIds: [],
      });
    } catch (err) {
      if (runTokenRef.current !== token) return;
      const msg = err instanceof Error ? err.message : 'Action Planner failed.';
      setErrors((prev) => ({ ...prev, plan: msg }));
      setStatuses((prev) => ({ ...prev, plan: 'error' }));
    } finally {
      if (runTokenRef.current === token) {
        setIsPlanningSolution(false);
      }
    }
  }

  function handleToggleStep(stepId: string) {
    setCompletedStepIds((prev) => {
      const next = prev.includes(stepId)
        ? prev.filter((id) => id !== stepId)
        : [...prev, stepId];

      if (activeCaseId) {
        upsertCase({
          id: activeCaseId,
          input,
          identified,
          rootCause,
          solutions,
          selectedSolutionId,
          actionPlan,
          completedStepIds: next,
        });
      }
      return next;
    });
  }

  function getActiveCaseSnapshot(): ResolutionCase | null {
    if (!activeCaseId) return null;
    return {
      id: activeCaseId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      input,
      identified,
      rootCause,
      solutions,
      selectedSolutionId,
      actionPlan,
      completedStepIds,
    };
  }

  async function handleCopyMarkdown() {
    const snapshot = getActiveCaseSnapshot();
    if (!snapshot) return;
    try {
      await navigator.clipboard.writeText(buildMarkdownReport(snapshot));
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      downloadMarkdownReport(snapshot);
    }
  }

  function handleDownloadMarkdown() {
    const snapshot = getActiveCaseSnapshot();
    if (!snapshot) return;
    downloadMarkdownReport(snapshot);
  }

  const breadcrumbLabel =
    activeView === 'ledger'
      ? 'Case Ledger'
      : identified?.title || 'New Operational Case';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Workspace Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[264px] bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
          <button
            type="button"
            onClick={handleNewCase}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect x="2" y="2" width="9" height="9" rx="2" fill="#0F172A" />
              <rect x="13" y="2" width="9" height="9" rx="2" fill="#2563EB" />
              <rect x="2" y="13" width="9" height="9" rx="2" fill="#94A3B8" />
              <rect x="13" y="13" width="9" height="9" rx="2" fill="#0F172A" />
            </svg>
            <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
              ResolveAI
            </span>
          </button>

          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
            className="p-1.5 text-slate-500 hover:text-slate-900 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-200 space-y-3">
          <button
            type="button"
            onClick={handleNewCase}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            New Problem Case
          </button>

          <nav className="space-y-1" aria-label="Workspace sections">
            <button
              type="button"
              onClick={() => {
                setActiveView('studio');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeView === 'studio'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Layers className="h-4 w-4 shrink-0" />
              Resolution Studio
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('ledger');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeView === 'ledger'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <FolderKanban className="h-4 w-4 shrink-0" />
                Case Ledger
              </span>
              <span className="font-mono text-slate-500 tabular-nums">{cases.length}</span>
            </button>
          </nav>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="text-xs font-medium text-slate-500 px-2 mb-2">
            Recent Resolutions
          </div>
          {cases.length === 0 ? (
            <p className="px-2 text-xs text-slate-400 leading-relaxed">
              Completed analyses and action plans will appear here automatically.
            </p>
          ) : (
            <div className="space-y-1">
              {cases.slice(0, 12).map((item) => {
                const isActive = item.id === activeCaseId && activeView === 'studio';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenCase(item)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-blue-50/70 text-slate-900'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-medium truncate">
                      {item.identified?.title || item.input.problemDescription}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {item.input.department.split(' ')[0]} ·{' '}
                      <span className="font-mono tabular-nums">
                        {new Date(item.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on Left + 1-2 Actions on Right */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
              className="p-2 -ml-2 text-slate-600 hover:text-slate-900 lg:hidden shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap shrink-0 hidden sm:inline">
                ResolveAI
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="text-slate-500 whitespace-nowrap shrink-0">
                {activeView === 'ledger' ? 'Operations' : 'Studio'}
              </span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-slate-900 truncate">
                {breadcrumbLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeView === 'studio' && identified && (
              <>
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedReport ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                      Copied Brief
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Brief
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </button>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-[1120px] mx-auto space-y-6">
            {activeView === 'ledger' ? (
              <CaseLedger
                cases={cases}
                activeCaseId={activeCaseId}
                onOpenCase={handleOpenCase}
                onDeleteCase={handleDeleteCase}
                onNewCase={handleNewCase}
              />
            ) : (
              <>
                <ProblemIntake
                  input={input}
                  onChange={setInput}
                  onSubmit={() => runPipeline('identify')}
                  onReset={handleNewCase}
                  isRunning={isRunning}
                  hasResults={hasAnyOutput}
                  collapsed={intakeCollapsed}
                  onToggleCollapse={() => setIntakeCollapsed((prev) => !prev)}
                />

                <PipelineTracker
                  statuses={statuses}
                  activeStage={activeStage}
                  onSelectStage={setActiveStage}
                  hasAnyOutput={hasAnyOutput}
                />

                {hasAnyOutput && (
                  <AgentViews
                    activeStage={activeStage}
                    statuses={statuses}
                    errors={errors}
                    identified={identified}
                    rootCause={rootCause}
                    solutions={solutions}
                    selectedSolutionId={selectedSolutionId}
                    actionPlan={actionPlan}
                    completedStepIds={completedStepIds}
                    onToggleStep={handleToggleStep}
                    onSelectSolutionForPlan={handleSelectSolutionForPlan}
                    onRetryStage={(stage) => runPipeline(stage)}
                    isPlanningSolution={isPlanningSolution}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
