# AI-Powered Test Case Generator & API Testing Assistant

## Project purpose
This project demonstrates practical AI-powered QA workflows for modern SDET teams. It helps convert feature stories and API definitions into test cases, then exports them into formats used by test management processes.

## Tech stack
- Frontend: `Next.js` + `TypeScript`
- Backend: `Node.js` + `Express` + `TypeScript`
- AI: `OpenAI API` (or fallback deterministic generator when no key is configured)
- Tests: `Playwright` (UI) and sample Postman collection
- Optional persistence: in-memory history with a clean API for easy extension to `SQLite`

## Repository structure
- `/frontend`: Next.js app for case input and result review
- `/backend`: Express API for LLM orchestration and schema-safe generation
- `/playwright-tests`: UI automation test examples
- `/tests`: Postman-like API test assets and API test data
- `/docs`: architecture and sample outputs for interview-ready explanation

## Features
- Test case generation from feature description, API endpoint, and user story
- AI-generated:
  - Functional test cases
  - Edge cases
  - Negative scenarios
- API testing assistant for endpoint/method/sample payload inputs
- Export:
  - JSON
  - CSV
  - TestRail-style JSON structure
- Test history API endpoint for traceability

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

Backend default: `http://localhost:5000`
Frontend default: `http://localhost:3000`

## API endpoints
- `POST /api/test-cases/generate`
- `POST /api/api-tests/generate`
- `GET /api/history`
- `GET /api/health`

## How this maps to SDET interview signals
- Demonstrates AI feature integration for test design automation
- Shows understanding of API testing workflows and structured edge-case coverage
- Includes automation-ready exports and test artifacts

## Resume description
Built an AI-powered test engineering platform with Next.js and Node.js that turns feature narratives and API definitions into structured test cases (functional, edge, and negative), accelerates API scenario creation, and exports outputs in JSON/CSV/TestRail-ready formats to support QA and release quality workflows.
