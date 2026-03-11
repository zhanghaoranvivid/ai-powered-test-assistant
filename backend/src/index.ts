import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { randomUUID } from "node:crypto";
import { generateApiCases, generateFeatureCases } from "./services/openaiClient.js";
import { addHistoryItem, getHistory } from "./services/history.js";
import type { GenerateApiTestRequest, GenerateTestCaseRequest } from "./types.js";

dotenv.config();

const app = express();
app.use(express.json());
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(",") : ["http://localhost:3000"],
  })
);

app.get("/api/health", (_, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.get("/api/history", (_, res) => {
  res.json({ items: getHistory() });
});

app.post("/api/test-cases/generate", async (req, res) => {
  const payload = req.body as GenerateTestCaseRequest;
  const hasRequired = Boolean(payload?.featureDescription && payload?.userStory);
  if (!hasRequired) {
    return res.status(400).json({ message: "featureDescription and userStory are required." });
  }

  const safePayload: GenerateTestCaseRequest = {
    featureDescription: String(payload.featureDescription),
    apiEndpoint: payload.apiEndpoint ? String(payload.apiEndpoint) : undefined,
    userStory: String(payload.userStory),
  };

  const result = await generateFeatureCases(safePayload);
  const historyItem = addHistoryItem({ type: "feature", request: safePayload });
  res.json({
    requestId: randomUUID(),
    source: result.source,
    generatedAt: new Date().toISOString(),
    cases: result.cases,
    historyId: historyItem.id,
  });
});

app.post("/api/api-tests/generate", async (req, res) => {
  const payload = req.body as GenerateApiTestRequest;
  if (!payload?.endpointUrl || !payload?.method) {
    return res.status(400).json({ message: "endpointUrl and method are required." });
  }

  const safePayload: GenerateApiTestRequest = {
    endpointUrl: String(payload.endpointUrl),
    method: String(payload.method) as GenerateApiTestRequest["method"],
    samplePayload: payload.samplePayload ? String(payload.samplePayload) : undefined,
  };

  const result = await generateApiCases(safePayload);
  const historyItem = addHistoryItem({ type: "api", request: safePayload });
  res.json({
    requestId: randomUUID(),
    source: result.source,
    generatedAt: new Date().toISOString(),
    cases: result.cases,
    historyId: historyItem.id,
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
