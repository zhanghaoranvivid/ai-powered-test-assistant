import { type GenerateApiTestRequest, type GenerateTestCaseRequest } from "./types";

export const buildFeatureTestCasePrompt = (payload: GenerateTestCaseRequest): string => {
  return `
You are a QA test design assistant for software teams.
Given the following inputs, generate exactly 6 to 10 test cases: 3 Functional, 3 Edge, 2 Negative.

Feature description:
${payload.featureDescription}

API endpoint:
${payload.apiEndpoint || "Not provided"}

User story:
${payload.userStory}

Return strict JSON in this shape:
{
  "cases": [
    {
      "id": "TC-001",
      "title": "short title",
      "type": "Functional | Edge | Negative",
      "steps": ["step 1", "step 2"],
      "expectedResult": "what should happen",
      "priority": "P1"
    }
  ]
}
`;
};

export const buildApiScenarioPrompt = (payload: GenerateApiTestRequest): string => {
  return `
You are a senior QA architect for API testing.
Given the endpoint details below, generate exactly 5 API test cases that include:
- happy path
- validation checks
- security or auth edge checks
- response shape checks

Endpoint URL: ${payload.endpointUrl}
Method: ${payload.method}
Sample payload: ${payload.samplePayload || "No payload"}

Return strict JSON in this shape:
{
  "cases": [
    {
      "id": "TC-API-001",
      "scenario": "scenario description",
      "payloadValidation": "what to validate on request",
      "expectedResponse": "expected response structure and status",
      "priority": "P1"
    }
  ]
}
`;
};
