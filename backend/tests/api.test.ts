import assert from "node:assert/strict";
import {
  analyzeFailure,
  generateApiDraft,
  generateBugReport,
  generatePlaywrightDraft,
  generateScenarios,
} from "../src/services/openaiClient.js";

process.env.OPENAI_API_KEY = "";

const scenario = await generateScenarios({
  featureDescription: "Password reset via email link",
  userStory: "As a customer, I can reset password safely.",
  acceptanceCriteria: "A valid link is generated.",
  apiDescription: "POST /api/password/reset",
  testTarget: "Both",
});

assert.equal(scenario.source, "fallback");
assert.ok(scenario.scenarios.length >= 2);
assert.ok(scenario.regressionChecklist.length >= 1);

const playwright = await generatePlaywrightDraft({
  featureDescription: "Login flow",
  userStory: "User can login",
  acceptanceCriteria: "Invalid password should fail",
  apiDescription: "",
  testTarget: "UI",
});

assert.equal(playwright.source, "fallback");
assert.ok(playwright.draft.script.includes("test"));

const api = await generateApiDraft({
  endpointUrl: "https://api.example.com/v1/login",
  method: "POST",
  samplePayload: '{"email":"qa@example.com"}',
});

assert.equal(api.source, "fallback");
assert.ok(api.draft.endpointUrl);

const failure = await analyzeFailure({
  failureText: "Error: timeout waiting for selector #submitBtn",
  context: "Playwright suite",
});

assert.equal(failure.source, "fallback");
assert.ok(failure.analysis.defectCategory.length > 0);

const bug = await generateBugReport({
  issueSummary: "Search returns stale data after pagination",
  analysis: failure.analysis,
});

assert.equal(bug.source, "fallback");
assert.ok(bug.report.title.length > 0);

console.log("Backend API feature tests passed (fallback mode)");
