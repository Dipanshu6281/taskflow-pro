# TaskFlow Pro

> A calmer way to manage personal projects and tasks.

An Apple-inspired, responsive MERN-stack portfolio application with a minimal workspace, personal Kanban board and completion analytics.

## Features

- Account registration and sign-in with JWT authentication and bcrypt password hashing
- User-scoped task creation, editing, deletion and deadlines
- Drag-and-drop Kanban board and list view
- Search across task titles and descriptions
- Live task counts and completion percentage
- Persistent task priorities and priority filtering
- Monthly deadline calendar and task analytics, including overdue counts
- Responsive UI and persistent light/dark appearance

## Stack

React · JavaScript · Vite · Node.js · Express · MongoDB · Mongoose · CSS

## Local setup

Requirements: Node.js 20+ and a running MongoDB instance.

```bash
npm install
cp .env.example .env
```

Set a unique JWT_SECRET of at least 32 characters in .env. Configure MONGODB_URI if needed. Never commit .env.

```bash
npm run build
npm start
```

Open http://127.0.0.1:3000. For development, run npm start and npm run dev in separate terminals.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Authenticate |
| GET | /api/tasks | List personal tasks |
| POST | /api/tasks | Create task |
| PATCH | /api/tasks/:id | Edit task |
| DELETE | /api/tasks/:id | Delete task |

Task endpoints require a Bearer token. Task fields: title, description, due, status, priority (High, Medium, Low).

## Automated checks

Run `npm test` with local MongoDB running. Tests use a randomly named temporary database and remove it afterward; they do not use the application database. Optional `TEST_MONGODB_URI` should point to a dedicated test MongoDB instance.

The integration suite checks authentication, invalid credentials, task creation/editing/deletion, priority validation and account isolation. GitHub Actions builds the frontend and runs the suite against MongoDB 8 on pushes and pull requests.

## Project status

AI-assisted portfolio MVP. The original MVP was opened locally; the latest UI and priority/calendar additions still require local build and smoke testing. No public deployment or team collaboration yet. API integration tests and CI are configured; browser end-to-end tests and full security review are still pending. Production use requires security hardening, including authentication rate limits and review of token storage. Use fictional data for demos.

See PROJECT.md for original setup notes.
