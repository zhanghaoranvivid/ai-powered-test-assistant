import {
  type ApiDraft,
  type FailureAnalysis,
  type GenerateApiRequest,
  type GenerateFailureRequest,
  type GenerateScenarioRequest,
  type PlaywrightDraft,
  type QaScenario,
  type RegressionChecklistItem,
} from "./types";

export const buildScenarioPrompt = (payload: GenerateScenarioRequest): string => {
  return `
You are a QA architect designing test scenarios for production-ready delivery.
Input:
- Feature description: ${payload.featureDescription || "Not provided"}
- User story: ${payload.userStory || "Not provided"}
- Acceptance criteria: ${payload.acceptanceCriteria || "Not provided"}
- API description: ${payload.apiDescription || "Not provided"}
- Test target: ${payload.testTarget || "Both"}

Return strict JSON:
{
  "scenarios": {
    "functional": [{
      "id": "SCN-001",
      "title": "",
      "type": "Functional",
      "steps": [""],
      "expectedResult": "",
      "priority": "P1"
    }],
    "edge": [{ "id": "SCN-E-001", "title": "", "type": "Edge", "steps": [""], "expectedResult": "", "priority": "P2" }],
    "negative": [{ "id": "SCN-N-001", "title": "", "type": "Negative", "steps": [""], "expectedResult": "", "priority": "P2" }]
  },
  "regressionChecklist": [{
    "id": "R-001",
    "area": "",
    "check": "",
    "priority": "P2"
  }]
}
`;
};

export const buildPlaywrightPrompt = (payload: GenerateScenarioRequest): string => {
  return `
You are a senior SDET generating Playwright TypeScript tests.
Use this context:
- feature: ${payload.featureDescription || "Not provided"}
- user story: ${payload.userStory || "Not provided"}
- acceptance criteria: ${payload.acceptanceCriteria || "Not provided"}

Return strict JSON with one file and full executable skeleton:
{
  "id": "PW-001",
  "title": "",
  "filePath": "tests/feature.spec.ts",
  "script": "import { test, expect } from '@playwright/test';\n\ntest(\"...\", async ({ page }) => { ... });"
}
`;
};

export const buildApiDraftPrompt = (payload: GenerateApiRequest): string => {
  return `
You are an API QA engineer generating API test drafts.
Input:
- endpoint: ${payload.endpointUrl}
- method: ${payload.method}
- samplePayload: ${payload.samplePayload || "none"}

Return strict JSON:
{
  "id": "API-D-001",
  "title": "",
  "endpointUrl": "",
  "method": "GET",
  "requestAssertion": "",
  "responseAssertion": ""
}
`;
};

export const buildFailureAnalysisPrompt = (payload: GenerateFailureRequest): string => {
  return `
You are a QA incident analyst. Infer from execution artifacts.
Failure text:
${payload.failureText}

Context:
${payload.context || "Not provided"}

Return strict JSON:
{
  "likelyRootCause": "",
  "defectCategory": "",
  "recommendedChecks": [""],
  "confidence": "Medium"
}
`;
};

export const buildBugReportPrompt = (
  issueSummary: string,
  analysis?: FailureAnalysis
): string => {
  return `
You are a bug triage engineer generating a concise developer-ready defect report.
Issue summary:
${issueSummary}

Failure analysis:
${analysis ? JSON.stringify(analysis, null, 2) : "Not provided"}

Return strict JSON:
{
  "id": "BUG-001",
  "title": "",
  "reproducibleSteps": [""],
  "expectedResult": "",
  "actualResult": "",
  "environment": "",
  "severity": "Medium"
}
`;
};

export const normalizeScenarioPayload = (scenarioPayload: {
  scenarios: QaScenario[] | { functional: QaScenario[]; edge: QaScenario[]; negative: QaScenario[] };
  regressionChecklist: RegressionChecklistItem[];
}) => {
  const buckets = scenarioPayload.scenarios as {
    functional?: QaScenario[];
    edge?: QaScenario[];
    negative?: QaScenario[];
    [key: string]: QaScenario[] | undefined;
  };

  const functional = buckets.functional || [];
  const edge = buckets.edge || [];
  const negative = buckets.negative || [];

  return {
    scenarios: [...functional, ...edge, ...negative],
    regressionChecklist: scenarioPayload.regressionChecklist,
  };
};
