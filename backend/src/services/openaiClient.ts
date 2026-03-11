import OpenAI from "openai";
import { z } from "zod";
import { buildApiScenarioPrompt, buildFeatureTestCasePrompt } from "../prompts.js";
import { type GenerateApiTestRequest, type GenerateTestCaseRequest, type TestCase, type ApiTestCase } from "../types.js";

const featureSchema = z.object({
  cases: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      type: z.enum(["Functional", "Edge", "Negative"]),
      steps: z.array(z.string()),
      expectedResult: z.string(),
      priority: z.enum(["P0", "P1", "P2", "P3", "P4"]),
    })
  ),
});

const apiSchema = z.object({
  cases: z.array(
    z.object({
      id: z.string(),
      scenario: z.string(),
      payloadValidation: z.string(),
      expectedResponse: z.string(),
      priority: z.enum(["P0", "P1", "P2", "P3", "P4"]),
    })
  ),
});

const fallbackFeature: TestCase[] = [
  {
    id: "TC-001",
    title: "Mandatory field validation works as expected",
    type: "Negative",
    steps: ["Submit feature input with missing mandatory field", "Observe validation response"],
    expectedResult: "The system flags the missing field and blocks invalid submission",
    priority: "P1",
  },
];

const fallbackApi: ApiTestCase[] = [
  {
    id: "TC-API-001",
    scenario: "Happy path returns expected status and shape",
    payloadValidation: "Required fields are present and typed correctly",
    expectedResponse: "Status 200 and JSON fields match spec",
    priority: "P1",
  },
];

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

export const generateFeatureCases = async (
  payload: GenerateTestCaseRequest
): Promise<{ source: "openai" | "fallback"; cases: TestCase[] }> => {
  const client = createClient();
  if (!client) return { source: "fallback", cases: fallbackFeature };

  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    messages: [
      { role: "system", content: "You are a senior QA engineer." },
      { role: "user", content: buildFeatureTestCasePrompt(payload) },
    ],
    response_format: { type: "json_object" },
    temperature: 0.2,
  });

  const content = completion.choices[0]?.message?.content || "{}";
  const parsed = parseJson(content, featureSchema);
  if (!parsed) return { source: "fallback", cases: fallbackFeature };
  return { source: "openai", cases: parsed.cases as TestCase[] };
};

export const generateApiCases = async (
  payload: GenerateApiTestRequest
): Promise<{ source: "openai" | "fallback"; cases: ApiTestCase[] }> => {
  const client = createClient();
  if (!client) return { source: "fallback", cases: fallbackApi };

  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    messages: [
      { role: "system", content: "You are a senior API test automation engineer." },
      { role: "user", content: buildApiScenarioPrompt(payload) },
    ],
    response_format: { type: "json_object" },
    temperature: 0.2,
  });

  const content = completion.choices[0]?.message?.content || "{}";
  const parsed = parseJson(content, apiSchema);
  if (!parsed) return { source: "fallback", cases: fallbackApi };
  return { source: "openai", cases: parsed.cases as ApiTestCase[] };
};
