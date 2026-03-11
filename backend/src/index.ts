import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { randomUUID } from "node:crypto";
import {
  analyzeFailure,
  generateApiDraft,
  generateBugReport,
  generatePlaywrightDraft,
  generateScenarios,
} from "./services/openaiClient.js";
import {
  getSessions,
  saveSession,
} from "./services/sessionStore.js";
import type {
  GenerateApiRequest,
  GenerateFailureRequest,
  GenerateScenarioRequest,
  GenerateAutomationRequest,
  GenerateBugRequest,
} from "./types.js";

dotenv.config();

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(",") : ["http://localhost:3000"],
  })
);

app.get("/api/health", (_, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.get("/api/sessions", async (_, res) => {
  const sessions = await getSessions();
  res.json({ count: sessions.length, sessions });
});

app.post("/api/workbench/generate-scenarios", async (req, res) => {
  const payload = req.body as GenerateScenarioRequest;
  const isEmpty = !payload || !(payload.featureDescription || payload.userStory || payload.acceptanceCriteria || payload.apiDescription);
  if (isEmpty) {
    return res.status(400).json({ message: "Provide at least one requirement input." });
  }

  const safe: GenerateScenarioRequest = {
    featureDescription: payload.featureDescription ? String(payload.featureDescription) : "",
    userStory: payload.userStory ? String(payload.userStory) : "",
    acceptanceCriteria: payload.acceptanceCriteria ? String(payload.acceptanceCriteria) : "",
    apiDescription: payload.apiDescription ? String(payload.apiDescription) : "",
    testTarget: payload.testTarget || "Both",
  };

  const result = await generateScenarios(safe);
  const saved = await saveSession(
    safe,
    "scenario",
    result.source,
    `${result.scenarios.length} scenarios + ${result.regressionChecklist.length} regression checks`,
    { cases: result.scenarios }
  );

  res.json({
    requestId: randomUUID(),
    source: result.source,
    generatedAt: new Date().toISOString(),
    sessionId: saved.id,
    scenarios: result.scenarios,
    regressionChecklist: result.regressionChecklist,
  });
});

app.post("/api/workbench/generate-automation", async (req, res) => {
  const payload = req.body as GenerateAutomationRequest;
  if (!payload?.automationType) {
    return res.status(400).json({ message: "automationType is required." });
  }

  const context = {
    featureDescription: String(payload.featureDescription || ""),
    userStory: String(payload.userStory || ""),
    acceptanceCriteria: String(payload.acceptanceCriteria || ""),
    apiDescription: String(payload.apiDescription || ""),
  };

  if (payload.automationType === "playwright") {
    const result = await generatePlaywrightDraft(context);
    const saved = await saveSession(context, "automation", result.source, `Playwright draft ${result.draft.filePath}`, {
      draft: result.draft,
    });

    return res.json({
      requestId: randomUUID(),
      source: result.source,
      generatedAt: new Date().toISOString(),
      sessionId: saved.id,
      draft: result.draft,
    });
  }

  if (payload.automationType === "api") {
    const method = payload.method && ["GET", "POST", "PUT", "PATCH", "DELETE"].includes(payload.method)
      ? payload.method
      : "POST";

    const apiPayload: GenerateApiRequest = {
      endpointUrl: String(payload.endpointUrl || payload.apiDescription || payload.featureDescription || "https://api.example.com"),
      method,
      samplePayload: payload.samplePayload?.trim() ? payload.samplePayload : undefined,
    };

    const result = await generateApiDraft(apiPayload);
    const saved = await saveSession(apiPayload, "automation", result.source, `API draft for ${apiPayload.endpointUrl}`, {
      draft: result.draft,
    });

    return res.json({
      requestId: randomUUID(),
      source: result.source,
      generatedAt: new Date().toISOString(),
      sessionId: saved.id,
      draft: result.draft,
    });
  }

  return res.status(400).json({ message: "Unsupported automationType" });
});

app.post("/api/workbench/analyze-failure", async (req, res) => {
  const payload = req.body as GenerateFailureRequest;
  if (!payload?.failureText?.trim()) {
    return res.status(400).json({ message: "failureText is required." });
  }

  const safePayload = {
    failureText: String(payload.failureText),
    context: payload.context ? String(payload.context) : undefined,
  };

  const result = await analyzeFailure(safePayload);
  const saved = await saveSession(safePayload, "failure", result.source, `Failure category: ${result.analysis.defectCategory}`, {
    analysis: result.analysis,
  });

  res.json({
    requestId: randomUUID(),
    source: result.source,
    generatedAt: new Date().toISOString(),
    sessionId: saved.id,
    analysis: result.analysis,
  });
});

app.post("/api/workbench/generate-bug-report", async (req, res) => {
  const payload = req.body as GenerateBugRequest;
  if (!payload?.issueSummary?.trim()) {
    return res.status(400).json({ message: "issueSummary is required." });
  }

  const analysis = payload.analysis
    ? {
        likelyRootCause: payload.analysis.likelyRootCause || "",
        defectCategory: payload.analysis.defectCategory || "Unknown",
        recommendedChecks: payload.analysis.recommendedChecks || [],
        confidence: payload.analysis.confidence || "Medium",
      }
    : undefined;

  const result = await generateBugReport({ issueSummary: String(payload.issueSummary), analysis });
  const saved = await saveSession(
    { issueSummary: String(payload.issueSummary) },
    "bug",
    result.source,
    `Bug draft: ${result.report.title}`,
    { bug: result.report }
  );

  res.json({
    requestId: randomUUID(),
    source: result.source,
    generatedAt: new Date().toISOString(),
    sessionId: saved.id,
    bugReport: result.report,
  });
});

app.use((err: Error, _: express.Request, res: express.Response, __: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

const PORT = Number(process.env.PORT || 5000);
app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});
