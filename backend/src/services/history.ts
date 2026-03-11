import { randomUUID } from "node:crypto";
import type { GenerateApiTestRequest, GenerateTestCaseRequest, HistoryItem } from "../types";

const history: HistoryItem[] = [];

export const addHistoryItem = (payload: {
  type: "feature" | "api";
  request: GenerateTestCaseRequest | GenerateApiTestRequest;
}) => {
  const item: HistoryItem = {
    id: randomUUID(),
    type: payload.type,
    request: payload.request,
    createdAt: new Date().toISOString(),
  };
  history.unshift(item);
  return item;
};

export const getHistory = () => history.slice(0, 30);
