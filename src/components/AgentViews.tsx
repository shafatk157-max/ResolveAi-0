import { AlertTriangle, Check, CheckSquare, Loader2, RefreshCw, Square } from 'lucide-react';
import type {
  ActionPlannerResult,
  AgentStageId,
  AgentStageStatus,
  ProblemIdentifierResult,
  RootCauseAnalyzerResult,
  SolutionGeneratorResult,
  SolutionOption,
} from '../types';

function SeverityText({ level }: { level: string }) {
  const colorClass =
    level === 'Critical' || level === 'Immediate' || level === 'High'
      ? 'text-red-700'
      : level === 'Medium'
        ? 'text-amber-700'
        : 'text-emerald-700';

  return <span className={`font-medium ${colorClass}`}>{level}</span>;
}

function StageSkeleton({ index, name, subtitle }: { index: string; name: string; subtitle: string }) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-xs font-mono text-slate-500 tabular-nums">{index}</div>
          <h2 className="text-base font-semibold text-slate-900 mt-0.5">{name}</h2>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-700">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{subtitle}</span>
        </div>
      </div>
      <div className="pt-5 space-y-4 animate-pulse">
        <div className="h-4 bg-slate-100 rounded w-3/4" />
        <div className="h-4 bg-slate-100 rounded w-1/2" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="h-20 bg-slate-100 rounded-lg" />
          <div className="h-20 bg-slate-100 rounded-lg" />
          <div className="h-20 bg-slate-100 rounded-lg" />
        </div>
      </div>
    </section>
  );
}

function StageError({
  index,
  name,
  error,
  onRetry,
}: {
  index: string;
  name: string;
  error: string;
  onRetry: () => void;
}) {
  return (
    <section className="bg-white border border-red-200 rounded-xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-mono text-slate-500 tabular-nums">{index}</div>
            <h2 className="text-base font-semibold text-slate-900">{name}</h2>
            <p className="text-sm text-red-700 mt-1">{error}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry From Here
        </button>
      </div>
    </section>
  );
}

interface AgentViewsProps {
  activeStage: AgentStageId | 'all';
  statuses: Record<AgentStageId, AgentStageStatus>;
  errors: Partial<Record<AgentStageId, string>>;
  identified?: ProblemIdentifierResult;
  rootCause?: RootCauseAnalyzerResult;
  solutions?: SolutionGeneratorResult;
  selectedSolutionId?: string;
  actionPlan?: ActionPlannerResult;
  completedStepIds: string[];
  onToggleStep: (stepId: string) => void;
  onSelectSolutionForPlan: (option: SolutionOption) => void;
  onRetryStage: (stage: AgentStageId) => void;
  isPlanningSolution: boolean;
}

export function AgentViews({
  activeStage,
  statuses,
  errors,
  identified,
  rootCause,
  solutions,
  selectedSolutionId,
  actionPlan,
  completedStepIds,
  onToggleStep,
  onSelectSolutionForPlan,
  onRetryStage,
  isPlanningSolution,
}: AgentViewsProps) {
  const showStage = (stage: AgentStageId) => activeStage === 'all' || activeStage === stage;

  return (
    <div className="space-y-6">
      {/* 01. PROBLEM IDENTIFIER */}
      {showStage('identify') && (
        <>
          {statuses.identify === 'running' && (
            <StageSkeleton
              index="01"
              name="Problem Identifier"
              subtitle="Structuring operational scope & business impact..."
            />
          )}
          {statuses.identify === 'error' && errors.identify && (
            <StageError
              index="01"
              name="Problem Identifier"
              error={errors.identify}
              onRetry={() => onRetryStage('identify')}
            />
          )}
          {identified && statuses.identify === 'completed' && (
            <section className="bg-white border border-slate-200 rounded-xl">
              <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums">01</span>
                    <span aria-hidden="true">·</span>
                    <span>Problem Identifier</span>
                    <span aria-hidden="true">·</span>
                    <span>Severity: <SeverityText level={identified.severity} /></span>
                  </div>
                  <h2 className="text-xl font-semibold text-slate-900 mt-1 text-balance">
                    {identified.title}
                  </h2>
                </div>
              </div>

              <div className="divide-y divide-slate-200">
                <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-4">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Executive Summary
                      </h3>
                      <p className="text-sm text-slate-800 leading-relaxed mt-1.5">
                        {identified.executiveSummary}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Formal Problem Statement
                      </h3>
                      <p className="text-sm text-slate-800 leading-relaxed mt-1.5">
                        {identified.problemStatement}
                      </p>
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-4 lg:border-l lg:border-slate-200 lg:pl-6">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Target Resolution Outcome
                      </h3>
                      <p className="text-sm font-medium text-slate-900 leading-relaxed mt-1.5">
                        {identified.targetOutcome}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Affected Functions
                      </h3>
                      <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">
                        {identified.affectedAreas.join(' · ')}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Key Stakeholders
                      </h3>
                      <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">
                        {identified.stakeholders.join(' · ')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                  <div className="p-6">
                    <div className="text-xs font-semibold text-slate-500">Operational Impact</div>
                    <p className="text-sm text-slate-800 mt-2 leading-relaxed">
                      {identified.businessImpact.operational}
                    </p>
                  </div>
                  <div className="p-6">
                    <div className="text-xs font-semibold text-slate-500">Financial & Cost Impact</div>
                    <p className="text-sm text-slate-800 mt-2 leading-relaxed">
                      {identified.businessImpact.financialOrCost}
                    </p>
                  </div>
                  <div className="p-6">
                    <div className="text-xs font-semibold text-slate-500">Customer & Team Impact</div>
                    <p className="text-sm text-slate-800 mt-2 leading-relaxed">
                      {identified.businessImpact.customerOrTeam}
                    </p>
                  </div>
                </div>

                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                      Constraints Identified
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-700">
                      {identified.constraintsIdentified.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs text-slate-400 tabular-nums mt-0.5">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                      Diagnostic Questions to Confirm
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-700">
                      {identified.clarifyingQuestions.map((q, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs text-slate-400 tabular-nums mt-0.5">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {/* 02. ROOT CAUSE ANALYZER */}
      {showStage('analyze') && (
        <>
          {statuses.analyze === 'running' && (
            <StageSkeleton
              index="02"
              name="Root Cause Analyzer"
              subtitle="Running 5-Whys & isolating systemic drivers..."
            />
          )}
          {statuses.analyze === 'error' && errors.analyze && (
            <StageError
              index="02"
              name="Root Cause Analyzer"
              error={errors.analyze}
              onRetry={() => onRetryStage('analyze')}
            />
          )}
          {rootCause && statuses.analyze === 'completed' && (
            <section className="bg-white border border-slate-200 rounded-xl">
              <div className="px-6 py-5 border-b border-slate-200">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono tabular-nums">02</span>
                  <span aria-hidden="true">·</span>
                  <span>Root Cause Analyzer</span>
                </div>
                <h2 className="text-lg font-semibold text-slate-900 mt-1">
                  Primary Root Cause Diagnosis
                </h2>
              </div>

              <div className="divide-y divide-slate-200">
                <div className="p-6 bg-slate-50/70">
                  <p className="text-base font-semibold text-slate-900 leading-relaxed">
                    {rootCause.primaryRootCause}
                  </p>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {rootCause.confidenceRationale}
                  </p>
                </div>

                {/* 5-Whys Chain */}
                <div className="p-6">
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
                    5-Whys Causal Progression
                  </h3>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                    {rootCause.fiveWhys.map((step) => (
                      <div
                        key={step.level}
                        className="grid grid-cols-1 md:grid-cols-12 gap-3 px-4 py-3.5 text-sm"
                      >
                        <div className="md:col-span-1 font-mono text-xs font-medium text-slate-500 tabular-nums pt-0.5">
                          Why {step.level}
                        </div>
                        <div className="md:col-span-5 font-medium text-slate-900">
                          {step.question}
                        </div>
                        <div className="md:col-span-6 text-slate-700 leading-relaxed">
                          {step.finding}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Contributing Factors Table */}
                <div className="p-6">
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
                    Systemic Contributing Factors
                  </h3>
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                        <tr>
                          <th className="py-2.5 px-4 font-medium">Category</th>
                          <th className="py-2.5 px-4 font-medium">Operational Driver</th>
                          <th className="py-2.5 px-4 font-medium text-right">Impact</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {rootCause.contributingFactors.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/60">
                            <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                              {item.category}
                            </td>
                            <td className="py-3 px-4 text-slate-700">{item.factor}</td>
                            <td className="py-3 px-4 text-right whitespace-nowrap text-xs">
                              <SeverityText level={item.impactLevel} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Symptoms vs Underlying Causes & Verification */}
                <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                      Surface Symptoms vs. Underlying Causes
                    </h3>
                    <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                      {rootCause.symptomsVsCauses.map((pair, idx) => (
                        <div key={idx} className="p-3.5 text-sm space-y-1">
                          <div className="text-slate-500 text-xs">
                            Symptom: <span className="text-slate-700 font-medium">{pair.symptom}</span>
                          </div>
                          <div className="text-slate-900">
                            Cause: {pair.underlyingCause}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                      Immediate Data Verification Checks
                    </h3>
                    <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                      {rootCause.verificationChecklist.map((item, idx) => (
                        <div key={idx} className="p-3.5 text-sm">
                          <div className="font-medium text-slate-900">{item.check}</div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                            <span>Source: {item.dataSource}</span>
                            <span aria-hidden="true">·</span>
                            <span>Owner: {item.ownerRole}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {/* 03. SOLUTION GENERATOR */}
      {showStage('solutions') && (
        <>
          {statuses.solutions === 'running' && (
            <StageSkeleton
              index="03"
              name="Solution Generator"
              subtitle="Evaluating tactical, core process & structural options..."
            />
          )}
          {statuses.solutions === 'error' && errors.solutions && (
            <StageError
              index="03"
              name="Solution Generator"
              error={errors.solutions}
              onRetry={() => onRetryStage('solutions')}
            />
          )}
          {solutions && statuses.solutions === 'completed' && (
            <section className="bg-white border border-slate-200 rounded-xl">
              <div className="px-6 py-5 border-b border-slate-200">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono tabular-nums">03</span>
                  <span aria-hidden="true">·</span>
                  <span>Solution Generator</span>
                </div>
                <h2 className="text-lg font-semibold text-slate-900 mt-1">
                  Evaluated Solution Pathways
                </h2>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {solutions.strategicDirection}
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  Recommendation Rationale: <span className="text-slate-700">{solutions.recommendationReason}</span>
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                {solutions.options.map((option) => {
                  const isRecommended = option.id === solutions.recommendedOptionId;
                  const isPlanned = option.id === selectedSolutionId;

                  return (
                    <div
                      key={option.id}
                      className={`p-6 flex flex-col justify-between gap-5 ${
                        isPlanned ? 'bg-blue-50/35' : 'bg-white'
                      }`}
                    >
                      <div className="space-y-4">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-slate-500">{option.tier}</span>
                            {isRecommended && (
                              <span className="font-semibold text-blue-700">Recommended</span>
                            )}
                          </div>
                          <h3 className="text-base font-semibold text-slate-900 mt-1.5 leading-snug">
                            {option.title}
                          </h3>
                          <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                            {option.summary}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 py-3 border-y border-slate-200 text-xs">
                          <div>
                            <div className="text-slate-500">Time to Impact</div>
                            <div className="font-medium text-slate-900 mt-0.5 tabular-nums">
                              {option.timeToImpact}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">Effort</div>
                            <div className="font-medium text-slate-900 mt-0.5">
                              {option.estimatedEffort}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">Cost Profile</div>
                            <div className="font-medium text-slate-900 mt-0.5">
                              {option.costProfile}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">Execution Risk</div>
                            <div className="mt-0.5">
                              <SeverityText level={option.riskLevel} />
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3 text-xs">
                          <div>
                            <div className="font-semibold text-slate-700 mb-1">Advantages</div>
                            <ul className="space-y-1 text-slate-600">
                              {option.pros.map((pro, idx) => (
                                <li key={idx} className="flex items-start gap-1.5">
                                  <span className="text-emerald-700 font-bold">+</span>
                                  <span>{pro}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <div className="font-semibold text-slate-700 mb-1">Trade-offs</div>
                            <ul className="space-y-1 text-slate-600">
                              {option.cons.map((con, idx) => (
                                <li key={idx} className="flex items-start gap-1.5">
                                  <span className="text-amber-700 font-bold">−</span>
                                  <span>{con}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isPlanningSolution}
                        onClick={() => onSelectSolutionForPlan(option)}
                        className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                          isPlanned
                            ? 'bg-slate-900 text-white'
                            : 'bg-white border border-slate-300 text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        {isPlanned ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Active in Action Plan
                          </>
                        ) : (
                          'Build Action Plan for This Option'
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* 04. ACTION PLANNER */}
      {showStage('plan') && (
        <>
          {statuses.plan === 'running' && (
            <StageSkeleton
              index="04"
              name="Action Planner"
              subtitle="Drafting phased tasks, owners, risk controls & KPIs..."
            />
          )}
          {statuses.plan === 'error' && errors.plan && (
            <StageError
              index="04"
              name="Action Planner"
              error={errors.plan}
              onRetry={() => onRetryStage('plan')}
            />
          )}
          {actionPlan && statuses.plan === 'completed' && (
            <ActionPlanSection
              actionPlan={actionPlan}
              completedStepIds={completedStepIds}
              onToggleStep={onToggleStep}
            />
          )}
        </>
      )}
    </div>
  );
}

function ActionPlanSection({
  actionPlan,
  completedStepIds,
  onToggleStep,
}: {
  actionPlan: ActionPlannerResult;
  completedStepIds: string[];
  onToggleStep: (stepId: string) => void;
}) {
  const totalSteps = actionPlan.phases.reduce((acc, p) => acc + p.steps.length, 0);
  const doneSteps = actionPlan.phases.reduce(
    (acc, p) => acc + p.steps.filter((s) => completedStepIds.includes(s.id)).length,
    0,
  );
  const progressPct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

  return (
    <section className="bg-white border border-slate-200 rounded-xl">
      <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums">04</span>
            <span aria-hidden="true">·</span>
            <span>Action Planner</span>
            <span aria-hidden="true">·</span>
            <span>Duration: <span className="tabular-nums text-slate-700 font-medium">{actionPlan.totalDuration}</span></span>
            <span aria-hidden="true">·</span>
            <span>Solution: <span className="text-slate-700 font-medium">{actionPlan.selectedSolutionTitle}</span></span>
          </div>
          <h2 className="text-lg font-semibold text-slate-900 mt-1 text-balance">
            {actionPlan.planTitle}
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed max-w-3xl">
            {actionPlan.executiveOverview}
          </p>
        </div>

        <div className="min-w-[180px] text-left sm:text-right">
          <div className="text-xs text-slate-500">Execution Progress</div>
          <div className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
            {doneSteps}/{totalSteps} steps ({progressPct}%)
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-blue-600 transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-200">
        {/* Phased Action Tables */}
        <div className="p-6 space-y-6">
          {actionPlan.phases.map((phase) => (
            <div key={phase.phaseNumber} className="border border-slate-200 rounded-lg overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
                <div>
                  <span className="font-mono text-xs text-slate-500 tabular-nums mr-2">
                    Phase {String(phase.phaseNumber).padStart(2, '0')}
                  </span>
                  <span className="text-sm font-semibold text-slate-900">
                    {phase.phaseName}
                  </span>
                  <p className="text-xs text-slate-500 mt-0.5">{phase.objective}</p>
                </div>
                <span className="text-xs font-mono text-slate-600 tabular-nums whitespace-nowrap">
                  {phase.timeframe}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      <th className="py-2.5 pl-4 pr-2 w-10 font-medium">Done</th>
                      <th className="py-2.5 px-3 font-medium">Action & Deliverable</th>
                      <th className="py-2.5 px-3 font-medium whitespace-nowrap">Owner</th>
                      <th className="py-2.5 px-3 font-medium whitespace-nowrap">Duration</th>
                      <th className="py-2.5 px-4 font-medium text-right whitespace-nowrap">Priority</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {phase.steps.map((step) => {
                      const isDone = completedStepIds.includes(step.id);
                      return (
                        <tr
                          key={step.id}
                          onClick={() => onToggleStep(step.id)}
                          className={`cursor-pointer transition-colors ${
                            isDone ? 'bg-slate-50/70' : 'hover:bg-slate-50/50'
                          }`}
                        >
                          <td className="py-3 pl-4 pr-2 align-top">
                            <button
                              type="button"
                              aria-label={`Mark "${step.action}" as ${isDone ? 'incomplete' : 'complete'}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleStep(step.id);
                              }}
                              className="text-slate-600 hover:text-blue-600 cursor-pointer mt-0.5"
                            >
                              {isDone ? (
                                <CheckSquare className="h-4 w-4 text-blue-600" />
                              ) : (
                                <Square className="h-4 w-4 text-slate-400" />
                              )}
                            </button>
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div
                              className={`font-medium ${
                                isDone ? 'line-through text-slate-400' : 'text-slate-900'
                              }`}
                            >
                              {step.action}
                            </div>
                            <div className="text-xs text-slate-500 mt-1">
                              Deliverable: {step.deliverable}
                              {step.dependency && step.dependency !== 'None' && (
                                <>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span>Depends on: {step.dependency}</span>
                                </>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top text-xs text-slate-700 whitespace-nowrap">
                            {step.ownerRole}
                          </td>
                          <td className="py-3 px-3 align-top text-xs font-mono text-slate-600 tabular-nums whitespace-nowrap">
                            {step.duration}
                          </td>
                          <td className="py-3 px-4 align-top text-right text-xs whitespace-nowrap">
                            <SeverityText level={step.priority} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>

        {/* Success KPIs & Risk Mitigations */}
        <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              Target Success KPIs
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-3.5 font-medium">Metric</th>
                    <th className="py-2.5 px-3.5 font-medium">Baseline</th>
                    <th className="py-2.5 px-3.5 font-medium">Target</th>
                    <th className="py-2.5 px-3.5 font-medium text-right">Cadence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {actionPlan.successKpis.map((kpi, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-3.5 font-medium text-slate-900">{kpi.metric}</td>
                      <td className="py-2.5 px-3.5 text-slate-600 tabular-nums">{kpi.baseline}</td>
                      <td className="py-2.5 px-3.5 font-medium text-emerald-700 tabular-nums">
                        {kpi.target}
                      </td>
                      <td className="py-2.5 px-3.5 text-right text-slate-500">{kpi.measurementCadence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              Implementation Risk Controls
            </h3>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
              {actionPlan.riskMitigations.map((item, idx) => (
                <div key={idx} className="p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{item.risk}</span>
                    <span className="text-slate-500 shrink-0">
                      Likelihood: <SeverityText level={item.likelihood} />
                    </span>
                  </div>
                  <div className="text-slate-700">Mitigation: {item.mitigation}</div>
                  <div className="text-slate-500">Contingency: {item.contingency}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
