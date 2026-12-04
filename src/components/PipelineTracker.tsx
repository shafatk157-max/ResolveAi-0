import { AlertCircle, Check, Compass, Lightbulb, ListChecks, Loader2, Search } from 'lucide-react';
import type { AgentStageId, AgentStageStatus } from '../types';

export interface StageDefinition {
  id: AgentStageId;
  index: string;
  name: string;
  role: string;
}

export const AGENT_STAGES: StageDefinition[] = [
  {
    id: 'identify',
    index: '01',
    name: 'Problem Identifier',
    role: 'Scope, impact & target criteria',
  },
  {
    id: 'analyze',
    index: '02',
    name: 'Root Cause Analyzer',
    role: '5-Whys & systemic drivers',
  },
  {
    id: 'solutions',
    index: '03',
    name: 'Solution Generator',
    role: 'Tactical & structural options',
  },
  {
    id: 'plan',
    index: '04',
    name: 'Action Planner',
    role: 'Phased execution roadmap',
  },
];

interface PipelineTrackerProps {
  statuses: Record<AgentStageId, AgentStageStatus>;
  activeStage: AgentStageId | 'all';
  onSelectStage: (stage: AgentStageId | 'all') => void;
  hasAnyOutput: boolean;
}

function getStageIcon(id: AgentStageId, status: AgentStageStatus) {
  if (status === 'running') {
    return <Loader2 className="h-4 w-4 animate-spin text-blue-600 shrink-0" />;
  }
  if (status === 'completed') {
    return <Check className="h-4 w-4 text-emerald-700 shrink-0" />;
  }
  if (status === 'error') {
    return <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />;
  }
  switch (id) {
    case 'identify':
      return <Compass className="h-4 w-4 text-slate-400 shrink-0" />;
    case 'analyze':
      return <Search className="h-4 w-4 text-slate-400 shrink-0" />;
    case 'solutions':
      return <Lightbulb className="h-4 w-4 text-slate-400 shrink-0" />;
    case 'plan':
      return <ListChecks className="h-4 w-4 text-slate-400 shrink-0" />;
  }
}

function getStatusLabel(status: AgentStageStatus): string {
  switch (status) {
    case 'running':
      return 'Running';
    case 'completed':
      return 'Ready';
    case 'error':
      return 'Failed';
    default:
      return 'Queued';
  }
}

export function PipelineTracker({
  statuses,
  activeStage,
  onSelectStage,
  hasAnyOutput,
}: PipelineTrackerProps) {
  return (
    <section aria-label="AI Agent Resolution Pipeline" className="bg-white border border-slate-200 rounded-xl">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
          <span>Agent Pipeline</span>
          <span className="text-slate-300" aria-hidden="true">
            /
          </span>
          <span className="text-slate-500 font-normal">Four sequential specialists</span>
        </div>

        {hasAnyOutput && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => onSelectStage('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeStage === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Full Dossier
            </button>
            {AGENT_STAGES.map((stage) => {
              const ready = statuses[stage.id] === 'completed' || statuses[stage.id] === 'running' || statuses[stage.id] === 'error';
              return (
                <button
                  key={stage.id}
                  type="button"
                  disabled={!ready}
                  onClick={() => onSelectStage(stage.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeStage === stage.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : ready
                        ? 'text-slate-600 hover:text-slate-900 cursor-pointer'
                        : 'text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {stage.index}. {stage.name.split(' ')[0]}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        {AGENT_STAGES.map((stage) => {
          const status = statuses[stage.id];
          const isSelected = activeStage === stage.id;
          const isClickable = status === 'completed' || status === 'running' || status === 'error';

          return (
            <button
              key={stage.id}
              type="button"
              disabled={!isClickable}
              onClick={() => isClickable && onSelectStage(stage.id)}
              className={`text-left px-5 py-4 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                isSelected
                  ? 'bg-blue-50/60'
                  : isClickable
                    ? 'hover:bg-slate-50 cursor-pointer'
                    : 'bg-white cursor-default'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {stage.index}
                </span>
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  {getStageIcon(stage.id, status)}
                  <span
                    className={
                      status === 'completed'
                        ? 'text-emerald-700'
                        : status === 'running'
                          ? 'text-blue-700'
                          : status === 'error'
                            ? 'text-red-700'
                            : 'text-slate-400'
                    }
                  >
                    {getStatusLabel(status)}
                  </span>
                </div>
              </div>
              <div className="text-sm font-semibold text-slate-900 leading-snug">
                {stage.name}
              </div>
              <div className="text-xs text-slate-500 mt-0.5 leading-snug">
                {stage.role}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
