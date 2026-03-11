# Backend README

## Run the backend
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

## Endpoints
- `GET /api/health`
- `GET /api/sessions`
- `POST /api/workbench/generate-scenarios`
- `POST /api/workbench/generate-automation`
- `POST /api/workbench/analyze-failure`
- `POST /api/workbench/generate-bug-report`

## Data persistence
Session records are stored in `backend/data/sessions.json` (created automatically).
