import type { ProblemInput } from '../types';

export interface ProblemPreset {
  id: string;
  label: string;
  summary: string;
  input: ProblemInput;
}

export const PROBLEM_PRESETS: ProblemPreset[] = [
  {
    id: 'warehouse-delays',
    label: 'Warehouse Dispatch Delays',
    summary: '40% of daily e-commerce orders missing same-day courier cutoff',
    input: {
      problemDescription:
        'Over the past 6 weeks, roughly 38% of our daily e-commerce orders are missing the 4:00 PM courier pickup cutoff. Pickers spend excessive time searching for misplaced SKUs in B-zone racks, packing stations run out of standard cartons mid-shift, and customer complaints about late deliveries have doubled.',
      department: 'Operations & Supply Chain',
      urgency: 'Critical (Immediate)',
      constraints: 'No new warehouse space; budget under $5,000 this quarter; 14 warehouse staff across 2 shifts.',
      language: 'Auto (Match Input)',
    },
  },
  {
    id: 'support-backlog',
    label: 'Support Ticket Backlog',
    summary: 'First-response SLA breached on billing and onboarding requests',
    input: {
      problemDescription:
        'Our B2B customer support queue has grown to 420 unresolved tickets with average first-response time slipping from 3 hours to 26 hours. Senior agents keep getting pulled into basic password/billing questions because Tier-1 lacks access to invoice logs, causing tier escalations to stall.',
      department: 'Customer Support & Service',
      urgency: 'High (This Week)',
      constraints: 'Cannot hire additional headcount until next quarter; using Zendesk and Stripe.',
      language: 'Auto (Match Input)',
    },
  },
  {
    id: 'invoice-reconciliation',
    label: 'Month-End Reconciliation Bottleneck',
    summary: 'Finance close delayed by 9 days due to manual vendor invoice matching',
    input: {
      problemDescription:
        'Monthly financial close is taking 14 business days instead of our 5-day target. Procurement submits purchase orders by email without standardized vendor IDs, forcing the 3-person accounting team to manually cross-check PDFs against bank statements and warehouse receiving slips.',
      department: 'Finance & Accounting',
      urgency: 'Medium (This Month)',
      constraints: 'Must preserve audit trail compliance; existing ERP cannot be replaced this year.',
      language: 'Auto (Match Input)',
    },
  },
  {
    id: 'roman-urdu-retail',
    label: 'Retail Branch Stockouts (Roman Urdu)',
    summary: 'Fast-moving items khatam ho jate hain jabke slow stock jama rehta hai',
    input: {
      problemDescription:
        'Hamare 4 retail branches mein har weekend fast-moving items out-of-stock ho jate hain jabke slow-moving inventory godown mein phansi rehti hai. Branch managers manual WhatsApp messages par restock mangte hain jis ki wajah se supplier orders late aur galat quantities mein jate hain.',
      department: 'Operations & Supply Chain',
      urgency: 'High (This Week)',
      constraints: 'Limited POS reporting; budget low; 1 central warehouse aur 4 branch supervisors.',
      language: 'Roman Urdu',
    },
  },
];
