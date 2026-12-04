import express from 'express';
import type { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import type {
  ActionPlannerResult,
  ProblemIdentifierResult,
  ProblemInput,
  RootCauseAnalyzerResult,
  SolutionGeneratorResult,
  SolutionOption,
} from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-4-hydrogen';

function createAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getLanguageInstruction(language?: string): string {
  if (language === 'Roman Urdu') {
    return 'Write all prose values clearly in natural, professional Roman Urdu (using standard English business terms where appropriate, like "SOP", "KPI", "inventory", "workflow"). Keep JSON keys exact.';
  }
  if (language === 'English') {
    return 'Write all prose values in clear, executive-grade English.';
  }
  return 'Match the language of the user problem description (if written in Roman Urdu or Urdu, respond naturally in that language with standard business terminology; if written in English, respond in clear executive English).';
}

async function callGeminiWithRetry<T>(
  taskFn: (ai: GoogleGenAI) => Promise<T>,
  retries = 2,
): Promise<T> {
  const ai = createAiClient();
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await taskFn(ai);
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('429') ||
        msg.toLowerCase().includes('unavailable') ||
        msg.toLowerCase().includes('timeout');
      if (!isTransient || attempt === retries) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 700 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

function handleApiError(res: Response, err: unknown, agentName: string) {
  const message = err instanceof Error ? err.message : String(err);
  if (message === 'MISSING_API_KEY') {
    res.status(400).json({
      error:
        'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets to run AI agents.',
    });
    return;
  }
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
    res.status(403).json({
      error:
        'The configured Gemini API key was rejected. Please verify your API key in Settings > Secrets.',
    });
    return;
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    res.status(429).json({
      error:
        'Rate limit reached for the Gemini API. Please wait a moment and retry, or check your quota in Settings > Secrets.',
    });
    return;
  }
  res.status(500).json({
    error: `${agentName} could not complete the request: ${message}`,
  });
}

function safeParseJson<T>(rawText: string | undefined, fallbackLabel: string): T {
  if (!rawText || !rawText.trim()) {
    throw new Error(`${fallbackLabel} returned an empty response.`);
  }
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Agent 1: Problem Identifier
  app.post('/api/agents/identify', async (req: Request, res: Response) => {
    try {
      const input = req.body as ProblemInput;
      if (!input?.problemDescription || input.problemDescription.trim().length < 10) {
        res.status(400).json({
          error: 'Please enter a clear business operational problem (at least 10 characters).',
        });
        return;
      }

      const result = await callGeminiWithRetry(async (ai) => {
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: [
            `Department / Functional Area: ${input.department}`,
            `Urgency Level: ${input.urgency}`,
            `Known Constraints / Budget / Context: ${input.constraints?.trim() || 'None specified'}`,
            `Raw Business Problem Description:\n${input.problemDescription.trim()}`,
          ].join('\n\n'),
          config: {
            systemInstruction: `You are Agent 1 (Problem Identifier) on the ResolveAI operational resolution platform. Your job is to transform a raw, messy business operational complaint into a crisp, structured operational problem definition. Avoid generic buzzwords; stay grounded in real business operations. ${getLanguageInstruction(input.language)}`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: {
                  type: Type.STRING,
                  description: 'Concise 4-8 word case title summarizing the core operational issue.',
                },
                executiveSummary: {
                  type: Type.STRING,
                  description: '2-3 sentence executive summary of the problem scope and stakes.',
                },
                problemStatement: {
                  type: Type.STRING,
                  description: 'Formal operational problem statement defining who, what, where, and measurable gap.',
                },
                severity: {
                  type: Type.STRING,
                  enum: ['Critical', 'High', 'Medium', 'Low'],
                },
                affectedAreas: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2-5 impacted workflows, teams, or business functions.',
                },
                stakeholders: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2-5 key stakeholder roles affected or needed for resolution.',
                },
                businessImpact: {
                  type: Type.OBJECT,
                  properties: {
                    operational: { type: Type.STRING },
                    financialOrCost: { type: Type.STRING },
                    customerOrTeam: { type: Type.STRING },
                  },
                  required: ['operational', 'financialOrCost', 'customerOrTeam'],
                },
                constraintsIdentified: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2-4 practical operational constraints inferred or provided.',
                },
                targetOutcome: {
                  type: Type.STRING,
                  description: 'Clear, measurable state when this problem is resolved.',
                },
                clarifyingQuestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2-3 practical diagnostic questions management should verify.',
                },
              },
              required: [
                'title',
                'executiveSummary',
                'problemStatement',
                'severity',
                'affectedAreas',
                'stakeholders',
                'businessImpact',
                'constraintsIdentified',
                'targetOutcome',
                'clarifyingQuestions',
              ],
            },
          },
        });

        return safeParseJson<ProblemIdentifierResult>(response.text, 'Problem Identifier');
      });

      res.json(result);
    } catch (err: unknown) {
      handleApiError(res, err, 'Problem Identifier');
    }
  });

  // Agent 2: Root Cause Analyzer
  app.post('/api/agents/analyze', async (req: Request, res: Response) => {
    try {
      const { input, identified } = req.body as {
        input: ProblemInput;
        identified: ProblemIdentifierResult;
      };

      if (!input?.problemDescription || !identified?.problemStatement) {
        res.status(400).json({ error: 'Identified problem context is required for root cause analysis.' });
        return;
      }

      const result = await callGeminiWithRetry(async (ai) => {
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: [
            `Original Problem Brief (${input.department}, ${input.urgency}):\n${input.problemDescription}`,
            `Constraints: ${input.constraints || 'None specified'}`,
            `Agent 1 Structured Problem Definition:\n${JSON.stringify(identified, null, 2)}`,
          ].join('\n\n'),
          config: {
            systemInstruction: `You are Agent 2 (Root Cause Analyzer) on the ResolveAI platform. Separate visible symptoms from systemic root causes using 5-Whys reasoning and multi-factor operational diagnostics (Process, People, Technology, Policy & Governance, Supply & External). Be specific, realistic, and practical for business operators. ${getLanguageInstruction(input.language)}`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                primaryRootCause: {
                  type: Type.STRING,
                  description: 'The single deepest systemic root cause driving the operational breakdown.',
                },
                confidenceRationale: {
                  type: Type.STRING,
                  description: 'Why this is the true root cause rather than a surface symptom.',
                },
                fiveWhys: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      level: { type: Type.INTEGER },
                      question: { type: Type.STRING },
                      finding: { type: Type.STRING },
                    },
                    required: ['level', 'question', 'finding'],
                  },
                  description: 'Exactly 5 sequential Why steps drilling from visible symptom to root cause.',
                },
                contributingFactors: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      category: {
                        type: Type.STRING,
                        enum: ['Process', 'People', 'Technology', 'Policy & Governance', 'Supply & External'],
                      },
                      factor: { type: Type.STRING },
                      impactLevel: {
                        type: Type.STRING,
                        enum: ['High', 'Medium', 'Low'],
                      },
                    },
                    required: ['category', 'factor', 'impactLevel'],
                  },
                  description: '4-5 concrete contributing factors across operational categories.',
                },
                symptomsVsCauses: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      symptom: { type: Type.STRING },
                      underlyingCause: { type: Type.STRING },
                    },
                    required: ['symptom', 'underlyingCause'],
                  },
                  description: '3 pairs separating visible surface symptoms from underlying operational causes.',
                },
                verificationChecklist: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      check: { type: Type.STRING },
                      dataSource: { type: Type.STRING },
                      ownerRole: { type: Type.STRING },
                    },
                    required: ['check', 'dataSource', 'ownerRole'],
                  },
                  description: '3 quick internal checks a manager can run to confirm the root cause with data.',
                },
              },
              required: [
                'primaryRootCause',
                'confidenceRationale',
                'fiveWhys',
                'contributingFactors',
                'symptomsVsCauses',
                'verificationChecklist',
              ],
            },
          },
        });

        return safeParseJson<RootCauseAnalyzerResult>(response.text, 'Root Cause Analyzer');
      });

      res.json(result);
    } catch (err: unknown) {
      handleApiError(res, err, 'Root Cause Analyzer');
    }
  });

  // Agent 3: Solution Generator
  app.post('/api/agents/solutions', async (req: Request, res: Response) => {
    try {
      const { input, identified, rootCause } = req.body as {
        input: ProblemInput;
        identified: ProblemIdentifierResult;
        rootCause: RootCauseAnalyzerResult;
      };

      if (!identified || !rootCause) {
        res.status(400).json({ error: 'Problem definition and root cause analysis are required.' });
        return;
      }

      const result = await callGeminiWithRetry(async (ai) => {
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: [
            `Department: ${input.department} | Urgency: ${input.urgency} | Constraints: ${input.constraints || 'None'}`,
            `Problem Definition:\n${JSON.stringify(identified, null, 2)}`,
            `Root Cause Analysis:\n${JSON.stringify(rootCause, null, 2)}`,
          ].join('\n\n'),
          config: {
            systemInstruction: `You are Agent 3 (Solution Generator) on the ResolveAI platform. Design 3 distinct, realistic business solutions directly addressing the identified root causes while respecting operational constraints:
1) id "opt-quick": tier "Quick Tactical Win" (fast stabilization within days)
2) id "opt-core": tier "Core Process Fix" (systematic workflow & accountability redesign)
3) id "opt-strategic": tier "Long-Term Structural" (tooling, automation, or structural capability upgrade)
Recommend the most balanced option based on the urgency and constraints. ${getLanguageInstruction(input.language)}`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                strategicDirection: {
                  type: Type.STRING,
                  description: '1-2 sentence executive framing of the solution landscape.',
                },
                recommendedOptionId: {
                  type: Type.STRING,
                  enum: ['opt-quick', 'opt-core', 'opt-strategic'],
                },
                recommendationReason: {
                  type: Type.STRING,
                  description: 'Clear explanation of why the recommended option best fits urgency and constraints.',
                },
                options: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: {
                        type: Type.STRING,
                        enum: ['opt-quick', 'opt-core', 'opt-strategic'],
                      },
                      tier: {
                        type: Type.STRING,
                        enum: ['Quick Tactical Win', 'Core Process Fix', 'Long-Term Structural'],
                      },
                      title: { type: Type.STRING },
                      summary: { type: Type.STRING },
                      addressesRootCause: { type: Type.STRING },
                      timeToImpact: { type: Type.STRING },
                      estimatedEffort: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
                      costProfile: { type: Type.STRING, enum: ['Minimal', 'Moderate', 'Significant'] },
                      riskLevel: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
                      pros: { type: Type.ARRAY, items: { type: Type.STRING } },
                      cons: { type: Type.ARRAY, items: { type: Type.STRING } },
                      prerequisites: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: [
                      'id',
                      'tier',
                      'title',
                      'summary',
                      'addressesRootCause',
                      'timeToImpact',
                      'estimatedEffort',
                      'costProfile',
                      'riskLevel',
                      'pros',
                      'cons',
                      'prerequisites',
                    ],
                  },
                },
              },
              required: ['strategicDirection', 'recommendedOptionId', 'recommendationReason', 'options'],
            },
          },
        });

        return safeParseJson<SolutionGeneratorResult>(response.text, 'Solution Generator');
      });

      res.json(result);
    } catch (err: unknown) {
      handleApiError(res, err, 'Solution Generator');
    }
  });

  // Agent 4: Action Planner
  app.post('/api/agents/plan', async (req: Request, res: Response) => {
    try {
      const { input, identified, rootCause, selectedSolution } = req.body as {
        input: ProblemInput;
        identified: ProblemIdentifierResult;
        rootCause: RootCauseAnalyzerResult;
        selectedSolution: SolutionOption;
      };

      if (!identified || !rootCause || !selectedSolution) {
        res.status(400).json({
          error: 'Problem definition, root cause analysis, and selected solution are required.',
        });
        return;
      }

      const result = await callGeminiWithRetry(async (ai) => {
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: [
            `Department: ${input.department} | Urgency: ${input.urgency} | Constraints: ${input.constraints || 'None'}`,
            `Problem Definition:\n${JSON.stringify(identified, null, 2)}`,
            `Primary Root Cause: ${rootCause.primaryRootCause}`,
            `Selected Solution to Implement:\n${JSON.stringify(selectedSolution, null, 2)}`,
          ].join('\n\n'),
          config: {
            systemInstruction: `You are Agent 4 (Action Planner) on the ResolveAI platform. Create a concrete, step-by-step execution blueprint for the selected solution. Organize into 3 logical phases (e.g., Phase 1: Immediate Stabilization & Alignment, Phase 2: Core Rollout & Process Cutover, Phase 3: Verification & Standard Operating Lock-In), each with 3-4 specific, assignable action steps, realistic owner roles, concrete deliverables, risk mitigations, and measurable KPIs. Every step id must be unique (e.g. "p1-s1", "p1-s2"). ${getLanguageInstruction(input.language)}`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                planTitle: { type: Type.STRING },
                selectedSolutionTitle: { type: Type.STRING },
                totalDuration: { type: Type.STRING },
                executiveOverview: { type: Type.STRING },
                phases: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      phaseNumber: { type: Type.INTEGER },
                      phaseName: { type: Type.STRING },
                      timeframe: { type: Type.STRING },
                      objective: { type: Type.STRING },
                      steps: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            id: { type: Type.STRING },
                            action: { type: Type.STRING },
                            ownerRole: { type: Type.STRING },
                            deliverable: { type: Type.STRING },
                            duration: { type: Type.STRING },
                            dependency: { type: Type.STRING },
                            priority: {
                              type: Type.STRING,
                              enum: ['Immediate', 'High', 'Standard'],
                            },
                          },
                          required: [
                            'id',
                            'action',
                            'ownerRole',
                            'deliverable',
                            'duration',
                            'dependency',
                            'priority',
                          ],
                        },
                      },
                    },
                    required: ['phaseNumber', 'phaseName', 'timeframe', 'objective', 'steps'],
                  },
                },
                riskMitigations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      risk: { type: Type.STRING },
                      likelihood: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
                      mitigation: { type: Type.STRING },
                      contingency: { type: Type.STRING },
                    },
                    required: ['risk', 'likelihood', 'mitigation', 'contingency'],
                  },
                },
                successKpis: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      metric: { type: Type.STRING },
                      baseline: { type: Type.STRING },
                      target: { type: Type.STRING },
                      measurementCadence: { type: Type.STRING },
                    },
                    required: ['metric', 'baseline', 'target', 'measurementCadence'],
                  },
                },
              },
              required: [
                'planTitle',
                'selectedSolutionTitle',
                'totalDuration',
                'executiveOverview',
                'phases',
                'riskMitigations',
                'successKpis',
              ],
            },
          },
        });

        return safeParseJson<ActionPlannerResult>(response.text, 'Action Planner');
      });

      res.json(result);
    } catch (err: unknown) {
      handleApiError(res, err, 'Action Planner');
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`ResolveAI server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ResolveAI server:', err);
  process.exit(1);
});
