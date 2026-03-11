# Architecture (AI-Assisted QA Automation Workbench)

## 1) UI layer (`/frontend`)
- Four-tab experience:
  - Scenario generation
  - Automation draft generation
  - Failure analysis
  - Bug report drafting
- Submits structured payloads to backend endpoints.
- Renders tables/cards and supports exports in JSON and CSV.
- Loads `/api/sessions` to display saved history.

## 2) AI orchestration layer (`/backend/src/index.ts`)
- Express route layer for all workflow actions.
- Input normalization and response formatting.
- Delegates generation and prompt composition to service modules.
- Writes every run to file-based history storage (`backend/data/sessions.json`).

## 3) LLM service layer (`/backend/src/services/openaiClient.ts`)
- Converts prompts from `/backend/src/prompts.ts`.
- Requests strict JSON from OpenAI.
- Uses zod schemas for stable runtime validation.
- Falls back to deterministic local templates when API key is unavailable.

## 4) Prompt layer (`/backend/src/prompts.ts`)
- Separate prompts for:
  - scenario + checklist generation
  - Playwright draft generation
  - API draft generation
  - failure analysis
  - bug report drafting

## 5) Persistence (`/backend/src/services/sessionStore.ts`)
- Persists generated sessions into a JSON file for simplicity.
- Ready to migrate to SQLite later using same interface.
