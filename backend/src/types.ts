export type Priority = "P0" | "P1" | "P2" | "P3" | "P4";

export interface TestCase {
  id: string;
  title: string;
  type: "Functional" | "Edge" | "Negative";
  steps: string[];
  expectedResult: string;
  priority: Priority;
}

export interface ApiTestCase {
  id: string;
  scenario: string;
  payloadValidation: string;
  expectedResponse: string;
  priority: Priority;
}

export interface GenerateTestCaseRequest {
  featureDescription: string;
  apiEndpoint?: string;
  userStory: string;
}

export interface GenerateApiTestRequest {
  endpointUrl: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  samplePayload?: string;
}

export interface HistoryItem {
  id: string;
  type: "feature" | "api";
  request: GenerateTestCaseRequest | GenerateApiTestRequest;
  createdAt: string;
}

