# Study Session Log

## What It Is

Study Session Log is a small web app for recording study topics, time spent, focus quality, dates, and learning notes so a personal learning history remains easy to revisit.

## The Problem It Solves

I kept finishing useful study sessions and then forgetting what I covered, how long it took, and where I should restart the next time I opened the project. This app gives each session a durable record, so I can begin the next study block from evidence instead of guessing.

## What I Intentionally Excluded

- **User authentication:** this MVP is designed for one person, so adding sessions or JWT-based login would introduce session management, password handling, and authorization complexity before the core data workflow has proven useful.
- **Reminders and calendar sync:** scheduled notifications would require a background job and an external calendar integration; those are valuable follow-up features but not necessary to solve the immediate memory problem.

## Tech Stack

- **Backend:** Node.js, Express, CORS, dotenv, and SQLite via better-sqlite3.
- **Frontend:** Vanilla HTML, CSS, and JavaScript with no build step.
- **Deployment target:** Render for the backend and GitHub Pages or Netlify for the frontend.

## Live Deployment

**Frontend:** To be added after the hosting services are connected.

**Backend:** To be added after the hosting service is connected.

The frontend keeps its backend address in `frontend/config.js`. Replace the local URL with the deployed API URL before publishing the static site.

## Data Model and CRUD Meaning

Each `study_sessions` record has the following fields:

| Field | Type | Purpose |
| --- | --- | --- |
| `id` | Integer | Unique record identifier. |
| `topic` | Text | The subject or task studied. |
| `duration_minutes` | Integer | Whole-number minutes spent studying. |
| `focus_score` | Integer | A self-rating from 1 to 5. |
| `notes` | Text | Optional context about what clicked or needs review. |
| `studied_on` | Date text | The calendar date in `YYYY-MM-DD` format. |
| `created_at` | Timestamp | Database creation time. |
| `updated_at` | Timestamp | Last update time. |

For this entity, **Create** means logging a new study session, **Read** means viewing the saved history and summary, **Update** means correcting or refining one session, and **Delete** means removing a session recorded by mistake.

## API Routes

The application has the four required CRUD routes plus a health check.

| Operation | Method | Route | Result |
| --- | --- | --- | --- |
| Health | GET | `/health` | Returns `{ "status": "ok" }`. |
| Create | POST | `/sessions` | Validates and inserts a session. |
| Read | GET | `/sessions` | Returns all sessions as a JSON array. |
| Update | PUT | `/sessions/:id` | Validates and updates one session. |
| Delete | DELETE | `/sessions/:id` | Removes one session and returns `204`. |

The backend validates the topic, duration, focus score, date, and note length before writing to SQLite. It also returns `400` responses for invalid input and `404` responses when an ID does not exist, so the frontend can display a useful failure state instead of silently failing.

## Run Locally

From the `backend` directory:

```bash
npm install
cp .env.example .env
npm test
npm start
```

Then open `frontend/index.html` in a browser. The default frontend configuration points to `http://localhost:3000`.

## Deployment Checklist

1. Deploy `backend` as a Render Web Service.
2. Use `npm install` as the build command and `node server.js` as the start command.
3. Set `PORT=3000` in the hosting environment.
4. Confirm the deployed API returns `{ "status": "ok" }` at `/health`.
5. Replace `BACKEND_URL` in `frontend/config.js` with the deployed backend URL.
6. Publish the `frontend` directory through GitHub Pages or Netlify.
7. Add the resulting frontend and backend URLs above and in the pull request description.

## Test Evidence

The backend test suite exercises the health check, all four CRUD operations, persistence through a read after creation, validation failures, and deletion of a missing record. The SQLite database is created at runtime in `backend/data` and is excluded from version control.
