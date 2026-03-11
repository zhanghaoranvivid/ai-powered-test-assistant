import OpenAI from "openai";
import { z } from "zod";
import {
  type ApiDraft,
  type FailureAnalysis,
  type GenerateApiRequest,
  type GenerateFailureRequest,
  type GenerateScenarioRequest,
  type QaScenario,
  type RegressionChecklistItem,
  type PlaywrightDraft,
  type BugReportDraft,
  type Priority,
} from "../types.js";
import {
  buildApiDraftPrompt,
  buildBugReportPrompt,
  buildFailureAnalysisPrompt,
  buildPlaywrightPrompt,
  buildScenarioPrompt,
  normalizeScenarioPayload,
} from "../prompts.js";

const scenarioSchema = z.object({
  scenarios: z.object({
    functional: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        type: z.enum(["Functional", "Edge", "Negative"]),
        steps: z.array(z.string()),
        expectedResult: z.string(),
        priority: z.enum(["P0", "P1", "P2", "P3", "P4"] as [Priority, ...Priority[]]),
      })
    ),
    edge: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        type: z.literal("Edge"),
        steps: z.array(z.string()),
        expectedResult: z.string(),
        priority: z.enum(["P0", "P1", "P2", "P3", "P4"] as [Priority, ...Priority[]]),
      })
    ),
    negative: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        type: z.literal("Negative"),
        steps: z.array(z.string()),
        expectedResult: z.string(),
        priority: z.enum(["P0", "P1", "P2", "P3", "P4"] as [Priority, ...Priority[]]),
      })
    ),
  }),
  regressionChecklist: z.array(
    z.object({ id: z.string(), area: z.string(), check: z.string(), priority: z.enum(["P0", "P1", "P2", "P3", "P4"] as [Priority, ...Priority[]]) })
  ),
});

const playwrightSchema = z.object({
  id: z.string(),
  title: z.string(),
  filePath: z.string(),
  script: z.string(),
});

const apiDraftSchema = z.object({
  id: z.string(),
  title: z.string(),
  endpointUrl: z.string(),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
  requestAssertion: z.string(),
  responseAssertion: z.string(),
});

const failureSchema = z.object({
  likelyRootCause: z.string(),
  defectCategory: z.string(),
  recommendedChecks: z.array(z.string()),
  confidence: z.enum(["High", "Medium", "Low"]),
});

const bugSchema = z.object({
  id: z.string(),
  title: z.string(),
  reproducibleSteps: z.array(z.string()),
  expectedResult: z.string(),
  actualResult: z.string(),
  environment: z.string(),
  severity: z.enum(["Critical", "High", "Medium", "Low"]),
});

const fallbackScenario = {
  scenarios: {
    functional: [
      {
        id: "SCN-001",
        title: "Mandatory field rejection",
        type: "Functional",
        steps: ["Open feature screen", "Submit without required input", "Observe response"],
        expectedResult: "System returns validation message and does not accept incomplete submission.",
        priority: "P1",
      },
    ],
    edge: [
      {
        id: "SCN-E-001",
        title: "Concurrent update behavior",
        type: "Edge",
        steps: ["Submit two actions rapidly", "Capture server response"],
        expectedResult: "Service remains consistent without duplicated records.",
        priority: "P2",
      },
    ],
    negative: [
      {
        id: "SCN-N-001",
        title: "Invalid credential handling",
        type: "Negative",
        steps: ["Send malformed payload", "Verify error path"],
        expectedResult: "Error response includes explicit validation detail.",
        priority: "P1",
      },
    ],
  },
  regressionChecklist: [
    { id: "R-001", area: "Auth", check: "Session expiry path works after timeout", priority: "P1" },
    { id: "R-002", area: "UI", check: "Input states reset after submission errors", priority: "P2" },
  ],
};

const fallbackPlaywright: PlaywrightDraft = {
  id: "PW-001",
  title: "Playwright smoke skeleton",
  filePath: "tests/feature-smoke.spec.ts",
  script: `import { test, expect } from '@playwright/test';\n\ntest('basic flow', async ({ page }) => {\n  await page.goto('/');\n  await expect(page).toHaveTitle(/./);\n});`,
};

const fallbackApiDraft: ApiDraft = {
  id: "API-D-001",
  title: "API draft with request/response assertions",
  endpointUrl: "https://api.example.com/v1/endpoint",
  method: "POST",
  requestAssertion: "Status code 200 and response includes requestId",
  responseAssertion: "Payload fields match schema and no unknown error object",
};

const fallbackFailure: FailureAnalysis = {
  likelyRootCause: "Input schema mismatch between UI payload and backend contract.",
  defectCategory: "Validation",
  recommendedChecks: ["Inspect API contract and request field names", "Re-run with exact headers", "Validate environment configs"],
  confidence: "Medium",
};

const fallbackBug: BugReportDraft = {
  id: "BUG-001",
  title: "UI to API contract mismatch triggers 400 without user guidance",
  reproducibleSteps: ["Open feature path", "Submit payload missing required field", "Observe request failure"],
  expectedResult: "User should see field-level validation message.",
  actualResult: "API returns 400 and generic error.",
  environment: "QA",
  severity: "Medium",
};

const createClient = () => {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;
  return new OpenAI({ apiKey });
};

const parseJson = <T>(text: string, schema: z.ZodSchema<T>): T | null => {
  try {
    const raw = JSON.parse(text);
    const parsed = schema.parse(raw);
    return parsed;
  } catch {
    return null;
  }
};

const askOpenAI = async (system: string, user: string, schema: z.ZodSchema<any>) => {
  const client = createClient();
  if (!client) return null;

  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: { type: "json_object" },
    temperature: 0.2,
  });

  const content = completion.choices[0]?.message?.content || "{}";
  return parseJson(content, schema);
};

export const generateScenarios = async (
  payload: GenerateScenarioRequest
): Promise<{ source: "openai" | "fallback"; scenarios: QaScenario[]; regressionChecklist: RegressionChecklistItem[] }> => {
  const parsed = await askOpenAI("You are a test architect.", buildScenarioPrompt(payload), scenarioSchema);
  if (!parsed) {
    const normalized = normalizeScenarioPayload(fallbackScenario);
    return { source: "fallback", ...normalized };
  }

  const normalized = normalizeScenarioPayload(parsed);
  return { source: "openai", ...normalized };
};

export const generatePlaywrightDraft = async (
  payload: GenerateScenarioRequest
): Promise<{ source: "openai" | "fallback"; draft: PlaywrightDraft }> => {
  const parsed = await askOpenAI("You are a Playwright test generator.", buildPlaywrightPrompt(payload), playwrightSchema);
  if (!parsed) return { source: "fallback", draft: fallbackPlaywright };
  return { source: "openai", draft: parsed as PlaywrightDraft };
};

export const generateApiDraft = async (
  payload: GenerateApiRequest
): Promise<{ source: "openai" | "fallback"; draft: ApiDraft }> => {
  const parsed = await askOpenAI("You are an API test engineer.", buildApiDraftPrompt(payload), apiDraftSchema);
  if (!parsed) return { source: "fallback", draft: fallbackApiDraft };
  return { source: "openai", draft: parsed as ApiDraft };
};

export const analyzeFailure = async (
  payload: GenerateFailureRequest
): Promise<{ source: "openai" | "fallback"; analysis: FailureAnalysis }> => {
  const parsed = await askOpenAI("You are a debugging analyst.", buildFailureAnalysisPrompt(payload), failureSchema);
  if (!parsed) return { source: "fallback", analysis: fallbackFailure };
  return { source: "openai", analysis: parsed as FailureAnalysis };
};

export const generateBugReport = async (
  payload: { issueSummary: string; analysis?: FailureAnalysis }
): Promise<{ source: "openai" | "fallback"; report: BugReportDraft }> => {
  const parsed = await askOpenAI(
    "You are a QA documentation specialist.",
    buildBugReportPrompt(payload.issueSummary, payload.analysis),
    bugSchema
  );
  if (!parsed) return { source: "fallback", report: fallbackBug };

  return { source: "openai", report: parsed as BugReportDraft };
};
