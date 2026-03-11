import assert from "node:assert/strict";
import { generateApiCases, generateFeatureCases } from "../src/services/openaiClient.js";

process.env.OPENAI_API_KEY = "";

const cases = await generateFeatureCases({
  featureDescription: "Checkout flow for subscription plans.",
  apiEndpoint: "/api/plans",
  userStory: "As a user, I can upgrade plan with card details.",
});

assert.ok(Array.isArray(cases.cases));
assert.equal(cases.source, "fallback");
assert.ok(cases.cases.length > 0);

const apiCases = await generateApiCases({
  endpointUrl: "https://api.example.com/v1/login",
  method: "POST",
  samplePayload: '{"email":"a@b.com"}',
});

assert.ok(Array.isArray(apiCases.cases));
assert.equal(apiCases.source, "fallback");
assert.ok(apiCases.cases.length > 0);

console.log("Backend fallback tests passed");
