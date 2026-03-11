import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import { dirname, join } from "node:path";
import type {
  BugReportDraft,
  FailureAnalysis,
  GenerateApiRequest,
  GenerateFailureRequest,
  GenerateScenarioRequest,
  HistoryItem,
  PlaywrightDraft,
  QaScenario,
} from "../types.js";

type StoredSession = HistoryItem & {
  payload: GenerateScenarioRequest | GenerateApiRequest | GenerateFailureRequest | { issueSummary: string };
  resultSummary: string;
  payloadKind?: string;
  results?: string;
};

const dataDir = join(process.cwd(), "data");
const dataFile = join(dataDir, "sessions.json");

const toHistory = (entry: StoredSession): HistoryItem => {
  const { createdAt, id, type, request, resultSummary, source } = entry;
  return { id, type, request: request as HistoryItem["request"], resultSummary, source, createdAt };
};

const readAll = async (): Promise<StoredSession[]> => {
  try {
    const raw = await fs.readFile(dataFile, "utf8");
    const parsed = JSON.parse(raw) as StoredSession[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeAll = async (items: StoredSession[]) => {
  await fs.mkdir(dirname(dataFile), { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(items.slice(0, 100), null, 2), "utf8");
};

export const saveSession = async (
  request: GenerateScenarioRequest | GenerateApiRequest | GenerateFailureRequest | { issueSummary: string },
  type: HistoryItem["type"],
  source: "openai" | "fallback",
  resultSummary: string,
  results?: {
    draft?: PlaywrightDraft | undefined;
    cases?: QaScenario[] | undefined;
    analysis?: FailureAnalysis | undefined;
    bug?: BugReportDraft | undefined;
  }
): Promise<HistoryItem> => {
  const all = await readAll();
  const payload = request as StoredSession["request"];
  const summaryPayload = {
    createdAt: new Date().toISOString(),
    id: randomUUID(),
    type,
    request: payload,
    source,
    resultSummary,
    payloadKind: String((request as { issueSummary?: string }).issueSummary ? "bug" : "generic"),
    results: results ? JSON.stringify(results) : undefined,
  } as StoredSession;

  all.unshift(summaryPayload);
  await writeAll(all);
  return toHistory(summaryPayload);
};

export const getSessions = async (): Promise<HistoryItem[]> => {
  const all = await readAll();
  return all.map(toHistory);
};

export const getSession = async (id: string): Promise<StoredSession | null> => {
  const all = await readAll();
  return all.find((entry) => entry.id === id) || null;
};
