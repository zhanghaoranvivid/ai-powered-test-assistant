"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Priority = "P0" | "P1" | "P2" | "P3" | "P4";
type ScenarioType = "Functional" | "Edge" | "Negative";
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type Source = "openai" | "fallback";

type QaScenario = {
  id: string;
  title: string;
  type: ScenarioType;
  steps: string[];
  expectedResult: string;
  priority: Priority;
};

type RegressionItem = { id: string; area: string; check: string; priority: Priority };

type PlaywrightDraft = { id: string; title: string; filePath: string; script: string };
type ApiDraft = {
  id: string;
  title: string;
  endpointUrl: string;
  method: Method;
  requestAssertion: string;
  responseAssertion: string;
};

type FailureAnalysis = {
  likelyRootCause: string;
  defectCategory: string;
  recommendedChecks: string[];
  confidence: "High" | "Medium" | "Low";
};

type BugReportDraft = {
  id: string;
  title: string;
  reproducibleSteps: string[];
  expectedResult: string;
  actualResult: string;
  environment: string;
  severity: "Critical" | "High" | "Medium" | "Low";
};

type SessionItem = {
  id: string;
  type: "scenario" | "automation" | "failure" | "bug";
  request: Record<string, unknown>;
  resultSummary: string;
  source: Source;
  createdAt: string;
};

type RequirementPayload = {
  featureDescription: string;
  userStory: string;
  acceptanceCriteria: string;
  apiDescription: string;
};

const baseApi = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const tabs = [
  "Test Scenario Generator",
  "Automation Draft Generator",
  "Failure Analysis",
  "Bug Report Drafting",
] as const;

const toCsv = (rows: Array<Record<string, unknown>>) => {
  if (rows.length === 0) return "";
  const keys = Object.keys(rows[0]);
  const escape = (value: unknown) => `"${String(value).replace(/"/g, '""')}"`;
  const body = rows.map((r) => keys.map((k) => escape(r[k] ?? "")).join(","));
  return [keys.join(","), ...body].join("\n");
};

const download = (content: string, fileName: string, type = "text/plain") => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
};

export default function Home() {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>(tabs[0]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [sessions, setSessions] = useState<SessionItem[]>([]);

  const [requirements, setRequirements] = useState<RequirementPayload>({
    featureDescription: "",
    userStory: "",
    acceptanceCriteria: "",
    apiDescription: "",
  });

  const [scenarios, setScenarios] = useState<QaScenario[]>([]);
  const [regression, setRegression] = useState<RegressionItem[]>([]);

  const [automationType, setAutomationType] = useState<"playwright" | "api">("playwright");
  const [apiEndpoint, setApiEndpoint] = useState("");
  const [apiMethod, setApiMethod] = useState<Method>("POST");
  const [samplePayload, setSamplePayload] = useState("");
  const [playwrightDraft, setPlaywrightDraft] = useState<PlaywrightDraft | null>(null);
  const [apiDraft, setApiDraft] = useState<ApiDraft | null>(null);

  const [failureText, setFailureText] = useState("");
  const [failureContext, setFailureContext] = useState("");
  const [failureAnalysis, setFailureAnalysis] = useState<FailureAnalysis | null>(null);

  const [issueSummary, setIssueSummary] = useState("");
  const [bugReport, setBugReport] = useState<BugReportDraft | null>(null);
  const [analysisJson, setAnalysisJson] = useState("");

  const requireReqInput = useMemo(() => {
    return Boolean(
      requirements.featureDescription.trim() ||
        requirements.userStory.trim() ||
        requirements.acceptanceCriteria.trim() ||
        requirements.apiDescription.trim()
    );
  }, [requirements]);

  const fetchSessions = async () => {
    const response = await fetch(`${baseApi}/api/sessions`);
    const data = await response.json();
    setSessions(data.sessions || []);
  };

  useEffect(() => {
    fetchSessions().catch(() => undefined);
  }, []);

  const postJson = async <T,>(url: string, body: Record<string, unknown>): Promise<T> => {
    const response = await fetch(`${baseApi}${url}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload?.message || "Request failed");
    return payload as T;
  };

  const submitScenario = async (event: FormEvent) => {
    event.preventDefault();
    if (!requireReqInput) {
      setMessage("Please provide at least one requirement field.");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const data = await postJson<{ source: Source; scenarios: QaScenario[]; regressionChecklist: RegressionItem[] }>(
        "/api/workbench/generate-scenarios",
        requirements as Record<string, unknown>
      );
      setScenarios(data.scenarios);
      setRegression(data.regressionChecklist);
      setMessage(`Generated ${data.scenarios.length} test scenarios (${data.source}).`);
      await fetchSessions();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Generation failed");
      setScenarios([]);
      setRegression([]);
    } finally {
      setLoading(false);
    }
  };

  const submitAutomation = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setPlaywrightDraft(null);
    setApiDraft(null);

    try {
      if (automationType === "playwright") {
        const data = await postJson<{ source: Source; draft: PlaywrightDraft }>(
          "/api/workbench/generate-automation",
          {
            ...requirements,
            automationType,
          }
        );
        setPlaywrightDraft(data.draft);
        setMessage(`Generated Playwright test skeleton (${data.source}).`);
      } else {
        const data = await postJson<{ source: Source; draft: ApiDraft }>(
          "/api/workbench/generate-automation",
          {
            automationType,
            endpointUrl: apiEndpoint,
            method: apiMethod,
            samplePayload,
          }
        );
        setApiDraft(data.draft);
        setMessage(`Generated API test draft (${data.source}).`);
      }
      await fetchSessions();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  const submitFailure = async (event: FormEvent) => {
    event.preventDefault();
    if (!failureText.trim()) {
      setMessage("Paste failed test output before analyzing.");
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const data = await postJson<{ source: Source; analysis: FailureAnalysis }>("/api/workbench/analyze-failure", {
        failureText,
        context: failureContext,
      });
      setFailureAnalysis(data.analysis);
      setAnalysisJson(JSON.stringify(data.analysis, null, 2));
      setMessage(`Failure analyzed (${data.source}).`);
      await fetchSessions();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Analysis failed");
      setFailureAnalysis(null);
      setAnalysisJson("");
    } finally {
      setLoading(false);
    }
  };

  const submitBug = async (event: FormEvent) => {
    event.preventDefault();
    if (!issueSummary.trim()) {
      setMessage("Enter issue summary to generate a bug report.");
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const analysis: FailureAnalysis | undefined = analysisJson
        ? (() => {
            try {
              return JSON.parse(analysisJson) as FailureAnalysis;
            } catch {
              return undefined;
            }
          })()
        : undefined;

      const data = await postJson<{ source: Source; bugReport: BugReportDraft }>(
        "/api/workbench/generate-bug-report",
        {
          issueSummary,
          analysis,
        }
      );
      setBugReport(data.bugReport);
      setMessage(`Bug report drafted (${data.source}).`);
      await fetchSessions();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Draft failed");
      setBugReport(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6 pb-16">
      <header className="mb-6 rounded-xl bg-slate-900 p-6 text-white">
        <h1 className="text-2xl font-bold">AI-Assisted QA Automation Workbench</h1>
        <p className="text-slate-200">Automated QA scenario design, test draft generation, failure analysis, and bug reporting.</p>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="mb-4 flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`rounded-lg border px-4 py-2 text-sm ${
                  activeTab === tab ? "bg-slate-900 text-white" : "bg-white"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {message ? <p className="mb-4 rounded-lg bg-amber-100 p-3 text-sm">{message}</p> : null}

          {activeTab === "Test Scenario Generator" && (
            <article className="rounded-xl bg-white p-4">
              <h2 className="text-lg font-semibold">1) Requirements input</h2>
              <form onSubmit={submitScenario} className="mt-3 grid gap-3">
                <label className="grid gap-1">
                  Feature description
                  <textarea
                    rows={3}
                    value={requirements.featureDescription}
                    onChange={(e) => setRequirements({ ...requirements, featureDescription: e.target.value })}
                    className="rounded border p-2"
                  />
                </label>
                <label className="grid gap-1">
                  User story
                  <textarea
                    rows={3}
                    value={requirements.userStory}
                    onChange={(e) => setRequirements({ ...requirements, userStory: e.target.value })}
                    className="rounded border p-2"
                  />
                </label>
                <label className="grid gap-1">
                  Acceptance criteria
                  <textarea
                    rows={3}
                    value={requirements.acceptanceCriteria}
                    onChange={(e) => setRequirements({ ...requirements, acceptanceCriteria: e.target.value })}
                    className="rounded border p-2"
                  />
                </label>
                <label className="grid gap-1">
                  API description
                  <textarea
                    rows={2}
                    value={requirements.apiDescription}
                    onChange={(e) => setRequirements({ ...requirements, apiDescription: e.target.value })}
                    className="rounded border p-2"
                  />
                </label>
                <div>
                  <button disabled={loading} className="rounded bg-slate-900 px-4 py-2 text-white" type="submit">
                    {loading ? "Generating..." : "Generate scenarios"}
                  </button>
                </div>
              </form>

              {scenarios.length > 0 ? (
                <div className="mt-4">
                  <div className="mb-3 flex gap-2">
                    <button
                      onClick={() =>
                        download(
                          JSON.stringify({ scenarios, regression }, null, 2),
                          "qa-scenarios.json"
                        )
                      }
                      className="rounded border bg-white px-3 py-2"
                    >
                      Export JSON
                    </button>
                    <button
                      onClick={() =>
                        download(
                          toCsv(
                            scenarios.map((s) => ({
                              id: s.id,
                              title: s.title,
                              type: s.type,
                              steps: s.steps.join(" | "),
                              expectedResult: s.expectedResult,
                              priority: s.priority,
                            }))
                          ),
                          "qa-scenarios.csv",
                          "text/csv"
                        )
                      }
                      className="rounded border bg-white px-3 py-2"
                    >
                      Export CSV
                    </button>
                  </div>
                  <div className="rounded border bg-slate-50 p-3">
                    <h3 className="font-semibold">Generated scenarios</h3>
                    <ul className="mt-2 space-y-2">
                      {scenarios.map((item) => (
                        <li key={item.id} className="rounded border bg-white p-3">
                          <p className="font-medium">
                            {item.id} · {item.type} · {item.priority}
                          </p>
                          <p>{item.title}</p>
                          <ol className="ml-5 list-decimal">
                            {item.steps.map((step, idx) => (
                              <li key={`${item.id}-step-${idx}`}>{step}</li>
                            ))}
                          </ol>
                          <p className="text-sm text-slate-600">Expected: {item.expectedResult}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-3 rounded border bg-white p-3">
                    <h3 className="font-semibold">Regression checklist</h3>
                    <ul className="mt-2 list-disc pl-5 text-sm">
                      {regression.map((item) => (
                        <li key={item.id}>
                          {item.area} · {item.check} ({item.priority})
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : null}
            </article>
          )}

          {activeTab === "Automation Draft Generator" && (
            <article className="rounded-xl bg-white p-4">
              <h2 className="text-lg font-semibold">2) Automation draft generator</h2>
              <form onSubmit={submitAutomation} className="mt-3 grid gap-3">
                <label className="grid gap-1">
                  Target
                  <select
                    value={automationType}
                    onChange={(e) => setAutomationType(e.target.value as "playwright" | "api")}
                    className="rounded border p-2"
                  >
                    <option value="playwright">Playwright UI test</option>
                    <option value="api">API test</option>
                  </select>
                </label>

                {automationType === "playwright" ? (
                  <>
                    <p className="text-sm text-slate-600">
                      Provide user story + acceptance criteria; optionally include API details.
                    </p>
                    <label className="grid gap-1">
                      User story
                      <textarea
                        rows={3}
                        value={requirements.userStory}
                        onChange={(e) => setRequirements({ ...requirements, userStory: e.target.value })}
                        className="rounded border p-2"
                      />
                    </label>
                    <label className="grid gap-1">
                      Acceptance criteria
                      <textarea
                        rows={3}
                        value={requirements.acceptanceCriteria}
                        onChange={(e) => setRequirements({ ...requirements, acceptanceCriteria: e.target.value })}
                        className="rounded border p-2"
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <label className="grid gap-1">
                      Endpoint URL
                      <input
                        required
                        value={apiEndpoint}
                        onChange={(e) => setApiEndpoint(e.target.value)}
                        className="rounded border p-2"
                        placeholder="https://api.example.com/v1/checkout"
                      />
                    </label>
                    <label className="grid gap-1">
                      Method
                      <select
                        value={apiMethod}
                        onChange={(e) => setApiMethod(e.target.value as Method)}
                        className="rounded border p-2"
                      >
                        {(["GET", "POST", "PUT", "PATCH", "DELETE"] as Method[]).map((method) => (
                          <option key={method} value={method}>
                            {method}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="grid gap-1">
                      Sample payload
                      <textarea
                        rows={3}
                        value={samplePayload}
                        onChange={(e) => setSamplePayload(e.target.value)}
                        className="rounded border p-2"
                        placeholder='{"currency":"USD","amount":100}'
                      />
                    </label>
                  </>
                )}

                <button disabled={loading} className="rounded bg-slate-900 px-4 py-2 text-white" type="submit">
                  {loading ? "Generating draft..." : "Generate draft"}
                </button>
              </form>

              {playwrightDraft && (
                <div className="mt-4 rounded border bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">Playwright draft: {playwrightDraft.title}</h3>
                      <p className="text-sm text-slate-600">{playwrightDraft.filePath}</p>
                    </div>
                    <button
                      onClick={() => download(playwrightDraft.script, `playwright-${playwrightDraft.id}.ts`)}
                      className="rounded border bg-white px-2 py-1"
                    >
                      Download
                    </button>
                  </div>
                  <pre className="mt-2 max-h-64 overflow-auto rounded bg-black p-3 text-xs text-white">
                    {playwrightDraft.script}
                  </pre>
                </div>
              )}

              {apiDraft && (
                <div className="mt-4 rounded border bg-slate-50 p-3">
                  <h3 className="font-semibold">API draft</h3>
                  <p className="text-sm">{apiDraft.title}</p>
                  <p className="text-sm text-slate-600">{apiDraft.endpointUrl}</p>
                  <p className="text-sm">Method: {apiDraft.method}</p>
                  <p className="text-sm">Request assertion: {apiDraft.requestAssertion}</p>
                  <p className="text-sm">Response assertion: {apiDraft.responseAssertion}</p>
                  <button
                    onClick={() =>
                      download(
                        JSON.stringify(apiDraft, null, 2),
                        `api-draft-${apiDraft.id}.json`
                      )
                    }
                    className="mt-3 rounded border bg-white px-2 py-1"
                  >
                    Download JSON
                  </button>
                </div>
              )}
            </article>
          )}

          {activeTab === "Failure Analysis" && (
            <article className="rounded-xl bg-white p-4">
              <h2 className="text-lg font-semibold">3) Failure log analyzer</h2>
              <form onSubmit={submitFailure} className="mt-3 grid gap-3">
                <label className="grid gap-1">
                  Failed test output / API error / execution log
                  <textarea
                    rows={6}
                    value={failureText}
                    onChange={(e) => setFailureText(e.target.value)}
                    className="rounded border p-2"
                  />
                </label>
                <label className="grid gap-1">
                  Optional context
                  <textarea
                    rows={2}
                    value={failureContext}
                    onChange={(e) => setFailureContext(e.target.value)}
                    className="rounded border p-2"
                  />
                </label>
                <button disabled={loading} className="rounded bg-slate-900 px-4 py-2 text-white" type="submit">
                  {loading ? "Analyzing..." : "Analyze failure"}
                </button>
              </form>

              {failureAnalysis && (
                <div className="mt-4 rounded border bg-slate-50 p-3">
                  <h3 className="font-semibold">Failure analysis result</h3>
                  <p>
                    <span className="font-medium">Root cause:</span> {failureAnalysis.likelyRootCause}
                  </p>
                  <p>
                    <span className="font-medium">Category:</span> {failureAnalysis.defectCategory}
                  </p>
                  <p>
                    <span className="font-medium">Confidence:</span> {failureAnalysis.confidence}
                  </p>
                  <ul className="mt-2 list-disc pl-5 text-sm">
                    {failureAnalysis.recommendedChecks.map((check, index) => (
                      <li key={`${check}-${index}`}>{check}</li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          )}

          {activeTab === "Bug Report Drafting" && (
            <article className="rounded-xl bg-white p-4">
              <h2 className="text-lg font-semibold">4) Bug report drafting</h2>
              <form onSubmit={submitBug} className="mt-3 grid gap-3">
                <label className="grid gap-1">
                  Issue summary
                  <textarea
                    rows={4}
                    value={issueSummary}
                    onChange={(e) => setIssueSummary(e.target.value)}
                    className="rounded border p-2"
                  />
                </label>
                <label className="grid gap-1">
                  Attach analysis JSON (optional)
                  <textarea
                    rows={5}
                    value={analysisJson}
                    onChange={(e) => setAnalysisJson(e.target.value)}
                    className="rounded border p-2"
                  />
                </label>
                <button disabled={loading} className="rounded bg-slate-900 px-4 py-2 text-white" type="submit">
                  {loading ? "Drafting..." : "Generate bug report"}
                </button>
              </form>

              {bugReport && (
                <div className="mt-4 rounded border bg-slate-50 p-3">
                  <h3 className="font-semibold">Draft report</h3>
                  <p>
                    <span className="font-medium">Title:</span> {bugReport.title}
                  </p>
                  <p>
                    <span className="font-medium">Severity:</span> {bugReport.severity}
                  </p>
                  <p>
                    <span className="font-medium">Environment:</span> {bugReport.environment}
                  </p>
                  <div className="mt-2">
                    <p className="font-medium">Repro steps</p>
                    <ol className="list-decimal pl-5 text-sm">
                      {bugReport.reproducibleSteps.map((item, index) => (
                        <li key={`step-${index}`}>{item}</li>
                      ))}
                    </ol>
                  </div>
                  <p className="text-sm mt-2">
                    <span className="font-medium">Expected:</span> {bugReport.expectedResult}
                  </p>
                  <p className="text-sm mt-1">
                    <span className="font-medium">Actual:</span> {bugReport.actualResult}
                  </p>
                  <button
                    onClick={() =>
                      download(
                        JSON.stringify(bugReport, null, 2),
                        `bug-report-${bugReport.id}.json`
                      )
                    }
                    className="mt-3 rounded border bg-white px-2 py-1"
                  >
                    Download JSON
                  </button>
                </div>
              )}
            </article>
          )}
        </div>

        <aside className="rounded-xl bg-white p-4 h-fit">
          <h2 className="text-base font-semibold">Saved sessions</h2>
          <button onClick={fetchSessions} className="mb-2 rounded border px-2 py-1 text-xs">
            Refresh
          </button>
          <ul className="space-y-2">
            {sessions.map((session) => (
              <li key={session.id} className="rounded border p-2 text-sm">
                <p className="font-medium">{session.type.toUpperCase()}</p>
                <p className="text-slate-600 text-xs">{new Date(session.createdAt).toLocaleString()}</p>
                <p className="truncate">{session.resultSummary}</p>
                <p className="text-xs text-slate-500">{session.source}</p>
              </li>
            ))}
            {sessions.length === 0 ? <p className="text-sm text-slate-500">No sessions yet.</p> : null}
          </ul>
        </aside>
      </section>
    </div>
  );
}
