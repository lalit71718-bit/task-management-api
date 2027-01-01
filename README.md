# Task Management REST API

A task management application with a Node.js, Express and MongoDB backend and a vanilla JavaScript frontend. It is being built in phases, with a focus on clean backend architecture.

> **Status: in progress.** The Express server, MongoDB connection, Task model and a health check endpoint work today. The task endpoints and frontend are not built yet.

For the ideas behind the code, see [Backend concepts in this project](docs/CONCEPTS.md).

## Progress

- [x] Phase 1: Project initialization
- [x] Phase 2: Express setup
- [x] Phase 3: Database connection
- [x] Phase 4: Task model
- [ ] Phase 5: Routes, controllers and services
- [ ] Phase 6: Validation and error handling
- [ ] Phase 7: Search, filtering, sorting and pagination
- [ ] Phase 8: Frontend
- [ ] Phase 9: Testing
- [ ] Phase 10: Final documentation

## Tech stack

| Purpose | Technology |
|---|---|
| Runtime | Node.js (CommonJS modules) |
| Web framework | Express 5 |
| Database | MongoDB with Mongoose |
| Validation | Zod (planned) |
| Configuration | dotenv |
| Frontend | HTML, CSS, vanilla JavaScript (planned) |
| Development | nodemon |

## Getting started

Requires Node.js 20.19 or later and a running MongoDB server (local or Atlas). The server exits with an error if it cannot connect.

```bash
git clone <repository-url>
cd <repository-folder>/backend
npm install
cp .env.example .env
npm run dev
```

Then open http://localhost:5000/api/health.

### Scripts

Run these from `backend/`.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the server and restarts it when files change |
| `npm start` | Starts the server with plain Node.js |

### Environment variables

Set these in `backend/.env`, which is never committed.

| Variable | Description | Example |
|---|---|---|
| `NODE_ENV` | Application mode | `development` |
| `PORT` | Port the server listens on | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/task_management` |

## API

### Available now

**`GET /api/health`** confirms that the server is running.

```json
{
  "success": true,
  "message": "Server is running"
}
```

### Planned

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/tasks` | Create a task |
| GET | `/api/tasks` | List tasks with search, filters, sorting and pagination |
| GET | `/api/tasks/:id` | Get one task |
| PUT | `/api/tasks/:id` | Update a task |
| PATCH | `/api/tasks/:id/complete` | Change completion status |
| DELETE | `/api/tasks/:id` | Delete a task |

## Architecture

The target design is MVC with a separate service layer:

```mermaid
flowchart TD
    A[Frontend] --> B[Express route]
    B --> C[Validation middleware]
    C --> D[Controller]
    D --> E[Service layer]
    E --> F[Mongoose model]
    F --> G[(MongoDB)]
```

Current files:

```text
backend/
├── app.js          Builds the Express app: middleware and routes
├── config/
│   └── db.js       Connects to MongoDB
├── models/
│   └── task.model.js   Task fields, rules and indexes
├── server.js       Loads settings, connects to MongoDB, starts the server
├── .env.example    Template for backend/.env
└── package.json    Dependencies and scripts
```

`app.js` and `server.js` are separate so that tests can import the app without opening a port.
