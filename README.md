# AI-Assisted QA Automation Workbench

An interview-ready portfolio project for SDET and QA Automation roles that demonstrates how LLMs can improve test strategy, automation authoring, and incident triage.

## Goal
Convert engineering requirements into:
- functional test scenarios
- negative cases
- edge cases
- regression checklists
- automation drafts for Playwright UI tests and API tests
- failure analysis and structured bug report drafts

## Tech stack
- Frontend: `Next.js` + `TypeScript` + `Tailwind CSS`
- Backend: `Node.js` + `Express` + `TypeScript`
- AI: `OpenAI API` with deterministic fallback responses when key is missing
- Storage: file-based sessions in `backend/data/sessions.json`
- Testing: `Playwright` and API smoke tests

## Folder structure
- `/frontend`
  - page with four tabs:
    - Test Scenario Generator
    - Automation Draft Generator
    - Failure Analysis
    - Bug Report Drafting
  - session panel
  - JSON/CSV exports
- `/backend`
  - Express APIs for AI generation and session history
  - schema validation + fallback generation
- `/playwright-tests`
  - UI regression scenarios for the core tabs
- `/tests`
  - Postman-style collection and environment
- `/docs`
  - architecture, prompts, sample outputs

## API endpoints
- `GET /api/health`
- `GET /api/sessions`
- `POST /api/workbench/generate-scenarios`
- `POST /api/workbench/generate-automation`
- `POST /api/workbench/analyze-failure`
- `POST /api/workbench/generate-bug-report`

## Quick start
```bash
cd backend
npm install
cp .env.example .env
npm run dev

cd ../frontend
npm install
cp .env.example .env.local
npm run dev
```

Frontend: `http://localhost:3000`
Backend: `http://localhost:5000`

## How it maps to JD language
- Shows AI exposure in daily QA workflow (scenario generation, automation authoring, analysis)
- Uses Selenium/Playwright-style test automation mindset with Playwright code output
- Demonstrates API testing support with API draft validations
- Produces structured artifacts (JSON/CSV) for review and traceability
- Includes testing posture (Playwright tests + backend route tests)
