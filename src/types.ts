export type DepartmentOption =
  | 'Operations & Supply Chain'
  | 'Customer Support & Service'
  | 'Sales & Revenue Ops'
  | 'Finance & Accounting'
  | 'Human Resources & People'
  | 'IT & Engineering Ops'
  | 'Manufacturing & Quality'
  | 'General Management';

export type UrgencyLevel = 'Critical (Immediate)' | 'High (This Week)' | 'Medium (This Month)' | 'Low (Strategic)';

export type OutputLanguage = 'Auto (Match Input)' | 'English' | 'Roman Urdu';

export interface ProblemInput {
  problemDescription: string;
  department: DepartmentOption;
  urgency: UrgencyLevel;
  constraints: string;
  language: OutputLanguage;
}

export interface ProblemIdentifierResult {
  title: string;
  executiveSummary: string;
  problemStatement: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  affectedAreas: string[];
  stakeholders: string[];
  businessImpact: {
    operational: string;
    financialOrCost: string;
    customerOrTeam: string;
  };
  constraintsIdentified: string[];
  targetOutcome: string;
  clarifyingQuestions: string[];
}

export interface FiveWhyStep {
  level: number;
  question: string;
  finding: string;
}

export interface ContributingFactor {
  category: 'Process' | 'People' | 'Technology' | 'Policy & Governance' | 'Supply & External';
  factor: string;
  impactLevel: 'High' | 'Medium' | 'Low';
}

export interface SymptomCausePair {
  symptom: string;
  underlyingCause: string;
}

export interface VerificationCheck {
  check: string;
  dataSource: string;
  ownerRole: string;
}

export interface RootCauseAnalyzerResult {
  primaryRootCause: string;
  confidenceRationale: string;
  fiveWhys: FiveWhyStep[];
  contributingFactors: ContributingFactor[];
  symptomsVsCauses: SymptomCausePair[];
  verificationChecklist: VerificationCheck[];
}

export interface SolutionOption {
  id: string;
  tier: 'Quick Tactical Win' | 'Core Process Fix' | 'Long-Term Structural';
  title: string;
  summary: string;
  addressesRootCause: string;
  timeToImpact: string;
  estimatedEffort: 'Low' | 'Medium' | 'High';
  costProfile: 'Minimal' | 'Moderate' | 'Significant';
  riskLevel: 'Low' | 'Medium' | 'High';
  pros: string[];
  cons: string[];
  prerequisites: string[];
}

export interface SolutionGeneratorResult {
  strategicDirection: string;
  recommendedOptionId: string;
  recommendationReason: string;
  options: SolutionOption[];
}

export interface ActionStep {
  id: string;
  action: string;
  ownerRole: string;
  deliverable: string;
  duration: string;
  dependency: string;
  priority: 'Immediate' | 'High' | 'Standard';
}

export interface ActionPhase {
  phaseNumber: number;
  phaseName: string;
  timeframe: string;
  objective: string;
  steps: ActionStep[];
}

export interface RiskMitigation {
  risk: string;
  likelihood: 'High' | 'Medium' | 'Low';
  mitigation: string;
  contingency: string;
}

export interface SuccessKpi {
  metric: string;
  baseline: string;
  target: string;
  measurementCadence: string;
}

export interface ActionPlannerResult {
  planTitle: string;
  selectedSolutionTitle: string;
  totalDuration: string;
  executiveOverview: string;
  phases: ActionPhase[];
  riskMitigations: RiskMitigation[];
  successKpis: SuccessKpi[];
}

export type AgentStageId = 'identify' | 'analyze' | 'solutions' | 'plan';

export type AgentStageStatus = 'idle' | 'running' | 'completed' | 'error';

export interface ResolutionCase {
  id: string;
  createdAt: string;
  updatedAt: string;
  input: ProblemInput;
  identified?: ProblemIdentifierResult;
  rootCause?: RootCauseAnalyzerResult;
  solutions?: SolutionGeneratorResult;
  selectedSolutionId?: string;
  actionPlan?: ActionPlannerResult;
  completedStepIds: string[];
}
