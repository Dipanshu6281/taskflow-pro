# TaskFlow Pro
A personal task management MVP using React, Express and MongoDB.

## Setup
Node.js 20+ and MongoDB required. Run npm install, copy .env.example to .env and set a unique JWT_SECRET of at least 32 characters. Run npm start in one terminal and npm run dev in another. Open the Vite URL. For production build use npm run build then npm start.

## Features
Registration/login, user-scoped tasks, Kanban drag/drop and accessible status selector, deadlines, search, counts and theme toggle.

## API
POST /api/auth/register or /api/auth/login (email, password). Other endpoints require Bearer token: GET/POST /api/tasks, PATCH/DELETE /api/tasks/:id. Task fields: title, description, due, status.

## Status
AI-assisted portfolio MVP. Team collaboration, rate limiting, production security review, integration tests and live deployment are future work. Do not use with sensitive data. Never commit .env.
