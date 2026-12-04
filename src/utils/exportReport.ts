import type { ResolutionCase } from '../types';

export function buildMarkdownReport(item: ResolutionCase): string {
  const lines: string[] = [];
  const title = item.identified?.title || 'Operational Resolution Report';
  lines.push(`# ${title}`);
  lines.push('');
  lines.push(`- **Department:** ${item.input.department}`);
  lines.push(`- **Urgency:** ${item.input.urgency}`);
  lines.push(`- **Generated:** ${new Date(item.updatedAt).toLocaleString()}`);
  if (item.input.constraints.trim()) {
    lines.push(`- **Constraints:** ${item.input.constraints.trim()}`);
  }
  lines.push('');

  lines.push('## Submitted Problem Brief');
  lines.push(item.input.problemDescription);
  lines.push('');

  if (item.identified) {
    lines.push('## 01. Problem Identifier');
    lines.push(`**Severity:** ${item.identified.severity}`);
    lines.push('');
    lines.push(`**Executive Summary:** ${item.identified.executiveSummary}`);
    lines.push('');
    lines.push(`**Formal Problem Statement:** ${item.identified.problemStatement}`);
    lines.push('');
    lines.push(`**Target Outcome:** ${item.identified.targetOutcome}`);
    lines.push('');
    lines.push('### Business Impact');
    lines.push(`- **Operational:** ${item.identified.businessImpact.operational}`);
    lines.push(`- **Financial / Cost:** ${item.identified.businessImpact.financialOrCost}`);
    lines.push(`- **Customer / Team:** ${item.identified.businessImpact.customerOrTeam}`);
    lines.push('');
  }

  if (item.rootCause) {
    lines.push('## 02. Root Cause Analyzer');
    lines.push(`**Primary Root Cause:** ${item.rootCause.primaryRootCause}`);
    lines.push('');
    lines.push(`**Rationale:** ${item.rootCause.confidenceRationale}`);
    lines.push('');
    lines.push('### 5-Whys Chain');
    item.rootCause.fiveWhys.forEach((step) => {
      lines.push(`${step.level}. **${step.question}** — ${step.finding}`);
    });
    lines.push('');
    lines.push('### Contributing Factors');
    item.rootCause.contributingFactors.forEach((f) => {
      lines.push(`- [${f.impactLevel} Impact] **${f.category}:** ${f.factor}`);
    });
    lines.push('');
  }

  if (item.solutions) {
    lines.push('## 03. Solution Generator');
    lines.push(`**Strategic Direction:** ${item.solutions.strategicDirection}`);
    lines.push(`**Recommended Choice Reason:** ${item.solutions.recommendationReason}`);
    lines.push('');
    item.solutions.options.forEach((opt) => {
      const isRec = opt.id === item.solutions?.recommendedOptionId ? ' (Recommended)' : '';
      lines.push(`### ${opt.tier}: ${opt.title}${isRec}`);
      lines.push(opt.summary);
      lines.push(`- **Time to Impact:** ${opt.timeToImpact} | **Effort:** ${opt.estimatedEffort} | **Cost:** ${opt.costProfile} | **Risk:** ${opt.riskLevel}`);
      lines.push(`- **Pros:** ${opt.pros.join('; ')}`);
      lines.push(`- **Cons:** ${opt.cons.join('; ')}`);
      lines.push('');
    });
  }

  if (item.actionPlan) {
    lines.push('## 04. Action Planner');
    lines.push(`**Plan Title:** ${item.actionPlan.planTitle}`);
    lines.push(`**Selected Solution:** ${item.actionPlan.selectedSolutionTitle}`);
    lines.push(`**Total Duration:** ${item.actionPlan.totalDuration}`);
    lines.push('');
    lines.push(item.actionPlan.executiveOverview);
    lines.push('');
    item.actionPlan.phases.forEach((phase) => {
      lines.push(`### Phase ${phase.phaseNumber}: ${phase.phaseName} (${phase.timeframe})`);
      lines.push(`*Objective:* ${phase.objective}`);
      phase.steps.forEach((step) => {
        const done = item.completedStepIds.includes(step.id) ? 'x' : ' ';
        lines.push(
          `- [${done}] **${step.action}** — Owner: ${step.ownerRole} | Duration: ${step.duration} | Deliverable: ${step.deliverable}`,
        );
      });
      lines.push('');
    });
    lines.push('### Success KPIs');
    item.actionPlan.successKpis.forEach((kpi) => {
      lines.push(`- **${kpi.metric}:** Baseline (${kpi.baseline}) -> Target (${kpi.target}) [${kpi.measurementCadence}]`);
    });
    lines.push('');
  }

  return lines.join('\n');
}

export function downloadMarkdownReport(item: ResolutionCase) {
  const markdown = buildMarkdownReport(item);
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug = (item.identified?.title || 'resolveai-case')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug || 'resolveai-case'}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
