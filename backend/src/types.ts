export type Priority = "P0" | "P1" | "P2" | "P3" | "P4";

export type ScenarioType = "Functional" | "Edge" | "Negative";

export interface QaScenario {
  id: string;
  title: string;
  type: ScenarioType;
  steps: string[];
  expectedResult: string;
  priority: Priority;
}

export interface RegressionChecklistItem {
  id: string;
  area: string;
  check: string;
  priority: Priority;
}

export interface ApiCase {
  id: string;
  scenario: string;
  payloadValidation: string;
  expectedResponse: string;
  priority: Priority;
}

export interface PlaywrightDraft {
  id: string;
  title: string;
  filePath: string;
  script: string;
}

export type ApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiDraft {
  id: string;
  title: string;
  endpointUrl: string;
  method: ApiMethod;
  requestAssertion: string;
  responseAssertion: string;
}

export interface FailureAnalysis {
  likelyRootCause: string;
  defectCategory: string;
  recommendedChecks: string[];
  confidence: "High" | "Medium" | "Low";
}

export interface BugReportDraft {
  id: string;
  title: string;
  reproducibleSteps: string[];
  expectedResult: string;
  actualResult: string;
  environment: string;
  severity: "Critical" | "High" | "Medium" | "Low";
}

export interface RequirementPayload {
  featureDescription?: string;
  userStory?: string;
  acceptanceCriteria?: string;
  apiDescription?: string;
}

export interface GenerateScenarioRequest extends RequirementPayload {
  testTarget?: "UI" | "API" | "Both";
}

export interface GenerateApiRequest {
  endpointUrl: string;
  method: ApiMethod;
  samplePayload?: string;
}

export interface GenerateAutomationRequest extends GenerateScenarioRequest {
  automationType: "playwright" | "api";
  endpointUrl?: string;
  method?: ApiMethod;
  samplePayload?: string;
}

export interface GenerateFailureRequest {
  failureText: string;
  context?: string;
}

export interface GenerateBugRequest {
  analysis?: FailureAnalysis;
  issueSummary: string;
}

export interface HistoryItem {
  id: string;
  type: "scenario" | "automation" | "failure" | "bug";
  request: RequirementPayload | GenerateApiRequest | GenerateFailureRequest | GenerateBugRequest;
  resultSummary: string;
  source: "openai" | "fallback";
  createdAt: string;
}
