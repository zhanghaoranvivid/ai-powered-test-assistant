# Architecture

The system has two services:
- Frontend (`/frontend`) handles input, visualization, and export.
- Backend (`/backend`) builds prompts, calls OpenAI, validates JSON schema, and returns structured test assets.

Data flow:
1. User submits feature or API details on the web form.
2. Backend receives request and sends a deterministic prompt to the LLM.
3. Response is parsed by schema validators to ensure format stability.
4. UI renders test cases in table form and allows one-click export.
5. Each generation is optionally stored in local history storage (ready to move to SQLite).
