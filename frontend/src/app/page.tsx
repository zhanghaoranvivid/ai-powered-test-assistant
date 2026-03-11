"use client";

import { FormEvent, useMemo, useState } from "react";

type TestCase = {
  id: string;
  title: string;
  type: "Functional" | "Edge" | "Negative";
  steps: string[];
  expectedResult: string;
  priority: "P0" | "P1" | "P2" | "P3" | "P4";
};

type ApiCase = {
  id: string;
  scenario: string;
  payloadValidation: string;
  expectedResponse: string;
  priority: "P0" | "P1" | "P2" | "P3" | "P4";
};

type FeaturePayload = {
  featureDescription: string;
  apiEndpoint: string;
  userStory: string;
};

type ApiPayload = {
  endpointUrl: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  samplePayload: string;
};

const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function Home() {
  const [featureForm, setFeatureForm] = useState<FeaturePayload>({
    featureDescription: "",
    apiEndpoint: "",
    userStory: "",
  });

  const [apiForm, setApiForm] = useState<ApiPayload>({
    endpointUrl: "",
    method: "POST",
    samplePayload: "",
  });

  const [featureCases, setFeatureCases] = useState<TestCase[]>([]);
  const [apiCases, setApiCases] = useState<ApiCase[]>([]);
  const [loadingFeature, setLoadingFeature] = useState(false);
  const [loadingApi, setLoadingApi] = useState(false);
  const [message, setMessage] = useState("");

  const toCsv = (rows: TestCase[]): string => {
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const headers = ["id", "title", "type", "steps", "expectedResult", "priority"];
    const body = rows.map((r) =>
      [r.id, r.title, r.type, r.steps.join(" | "), r.expectedResult, r.priority]
        .map((c) => escape(c))
        .join(",")
    );
    return [headers.join(","), ...body].join("\n");
  };

  const triggerDownload = (content: string, name: string, type = "text/plain") => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const asTestRail = (rows: TestCase[]) =>
    JSON.stringify(
      {
        format: "TestRail",
        generatedAt: new Date().toISOString(),
        testCases: rows.map((r) => ({
          title: r.title,
          section: r.type,
          template: "Test Case",
          priority: r.priority,
          steps: r.steps,
          expected: r.expectedResult,
          custom_id: r.id,
        })),
      },
      null,
      2
    );

  const canExport = useMemo(() => featureCases.length > 0, [featureCases]);

  const submitFeature = async (event: FormEvent) => {
    event.preventDefault();
    setLoadingFeature(true);
    setMessage("");
    try {
      const response = await fetch(`${apiBase}/api/test-cases/generate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(featureForm),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Request failed");
      setFeatureCases(data.cases || []);
      setMessage(`Generated ${data.cases?.length || 0} functional test cases (${data.source}).`);
    } catch (error) {
      const text = error instanceof Error ? error.message : "Generation error";
      setMessage(text);
      setFeatureCases([]);
    } finally {
      setLoadingFeature(false);
    }
  };

  const submitApi = async (event: FormEvent) => {
    event.preventDefault();
    setLoadingApi(true);
    setMessage("");
    try {
      const response = await fetch(`${apiBase}/api/api-tests/generate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(apiForm),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data?.message || "Request failed");
      setApiCases(data.cases || []);
      setMessage(`Generated ${data.cases?.length || 0} API test scenarios (${data.source}).`);
    } catch (error) {
      const text = error instanceof Error ? error.message : "Generation error";
      setMessage(text);
      setApiCases([]);
    } finally {
      setLoadingApi(false);
    }
  };

  return (
    <main>
      <h1>AI-Powered Test Assistant</h1>
      <p>Generate test cases and API scenarios from natural language requirements.</p>

      {message ? <p>{message}</p> : null}

      <section>
        <h2>1. Generate functional test cases</h2>
        <form onSubmit={submitFeature}>
          <label>
            Feature description
            <textarea
              rows={4}
              required
              value={featureForm.featureDescription}
              onChange={(e) => setFeatureForm({ ...featureForm, featureDescription: e.target.value })}
            />
          </label>
          <label>
            API endpoint
            <input
              value={featureForm.apiEndpoint}
              onChange={(e) => setFeatureForm({ ...featureForm, apiEndpoint: e.target.value })}
              placeholder="/api/payments"
            />
          </label>
          <label>
            User story
            <textarea
              rows={4}
              required
              value={featureForm.userStory}
              onChange={(e) => setFeatureForm({ ...featureForm, userStory: e.target.value })}
            />
          </label>
          <button type="submit" disabled={loadingFeature}>
            {loadingFeature ? "Generating..." : "Generate test cases"}
          </button>
        </form>

        <div style={{ marginTop: 12 }}>
          <button onClick={() => triggerDownload(JSON.stringify(featureCases, null, 2), "test-cases.json")} disabled={!canExport}>
            Export JSON
          </button>
          <button onClick={() => triggerDownload(toCsv(featureCases), "test-cases.csv", "text/csv")} disabled={!canExport}>
            Export CSV
          </button>
          <button onClick={() => triggerDownload(asTestRail(featureCases), "testrail-test-cases.json")} disabled={!canExport}>
            Export TestRail
          </button>
        </div>

        <table style={{ marginTop: 12 }}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Type</th>
              <th>Title</th>
              <th>Steps</th>
              <th>Expected result</th>
              <th>Priority</th>
            </tr>
          </thead>
          <tbody>
            {featureCases.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>{c.type}</td>
                <td>{c.title}</td>
                <td>
                  <ul>
                    {c.steps.map((s, index) => (
                      <li key={`${c.id}-${index}`}>{s}</li>
                    ))}
                  </ul>
                </td>
                <td>{c.expectedResult}</td>
                <td>{c.priority}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>2. API testing assistant</h2>
        <form onSubmit={submitApi}>
          <label>
            Endpoint URL
            <input
              required
              value={apiForm.endpointUrl}
              onChange={(e) => setApiForm({ ...apiForm, endpointUrl: e.target.value })}
              placeholder="https://api.example.com/v1/payments"
            />
          </label>
          <label>
            HTTP method
            <select
              value={apiForm.method}
              onChange={(e) => setApiForm({ ...apiForm, method: e.target.value as ApiPayload["method"] })}
            >
              <option>GET</option>
              <option>POST</option>
              <option>PUT</option>
              <option>PATCH</option>
              <option>DELETE</option>
            </select>
          </label>
          <label>
            Sample payload
            <textarea
              rows={4}
              value={apiForm.samplePayload}
              onChange={(e) => setApiForm({ ...apiForm, samplePayload: e.target.value })}
              placeholder='{"amount": 100, "currency": "USD"}'
            />
          </label>
          <button type="submit" disabled={loadingApi}>
            {loadingApi ? "Generating..." : "Generate API tests"}
          </button>
        </form>

        <table style={{ marginTop: 12 }}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Scenario</th>
              <th>Payload validation</th>
              <th>Expected response</th>
              <th>Priority</th>
            </tr>
          </thead>
          <tbody>
            {apiCases.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>{c.scenario}</td>
                <td>{c.payloadValidation}</td>
                <td>{c.expectedResponse}</td>
                <td>{c.priority}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
