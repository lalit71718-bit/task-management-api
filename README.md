# Task Management REST API

A task management application with a Node.js, Express and MongoDB backend and a vanilla JavaScript frontend. It is being built in phases, with a focus on clean backend architecture.

> **Status: in progress.** The API, the browser dashboard and the automated tests all work today. Only the final documentation is left.

For the ideas behind the code, see [Backend concepts in this project](docs/CONCEPTS.md).

## Progress

- [x] Phase 1: Project initialization
- [x] Phase 2: Express setup
- [x] Phase 3: Database connection
- [x] Phase 4: Task model
- [x] Phase 5: Routes, controllers and services
- [x] Phase 6: Validation and error handling
- [x] Phase 7: Search, filtering, sorting and pagination
- [x] Phase 8: Frontend
- [x] Phase 9: Testing
- [ ] Phase 10: Final documentation

## Tech stack

| Purpose | Technology |
|---|---|
| Runtime | Node.js (CommonJS modules) |
| Web framework | Express 5 |
| Database | MongoDB with Mongoose |
| Validation | Zod |
| Configuration | dotenv |
| Frontend | HTML, CSS, vanilla JavaScript |
| Testing | Jest, Supertest, Postman |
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

Then open http://localhost:5000 to use the app. Express serves the frontend, so it needs no separate server.

### Scripts

Run these from `backend/`.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the server and restarts it when files change |
| `npm start` | Starts the server with plain Node.js |
| `npm test` | Runs the automated tests, using a separate test database |

See the [testing guide](docs/TESTING.md) for details and a Postman collection.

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

### Tasks

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/tasks` | Create a task |
| GET | `/api/tasks` | List tasks with search, filters, sorting and pagination |
| GET | `/api/tasks/:id` | Get one task |
| PUT | `/api/tasks/:id` | Replace a task (fields left out are reset) |
| PATCH | `/api/tasks/:id/complete` | Change completion status |
| DELETE | `/api/tasks/:id` | Delete a task |

Example body for POST and PUT (only `title` is required):

```json
{
  "title": "Write report",
  "description": "First quarter summary",
  "priority": "high",
  "dueDate": "2027-02-01"
}
```

Body for PATCH: `{ "completed": true }`

Successful responses contain `success`, `message` and `data`. 

### Query parameters for `GET /api/tasks`

All of them are optional and can be combined.

| Parameter | Values | Default |
|---|---|---|
| `search` | Text to find in the title, ignoring case | none |
| `completed` | `true` or `false` | all |
| `priority` | `low`, `medium` or `high` | all |
| `sortBy` | `createdAt` or `dueDate` | `createdAt` |
| `order` | `asc` or `desc` | `desc` |
| `page` | 1 or higher | `1` |
| `limit` | 1 to 100 | `10` |

Example: `GET /api/tasks?search=report&completed=false&sortBy=dueDate&order=asc&page=1&limit=5`

List responses also include:

```json
"pagination": { "page": 1, "limit": 10, "total": 25, "totalPages": 3 }
```

Tasks without a due date come first when sorting by `dueDate` in ascending order.

### Errors

Every error has the same shape. `errors` appears only when validation fails.

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "title", "message": "Title is required" }]
}
```

| Status | When |
|---|---|
| 400 | Invalid body, JSON, task ID or query parameter |
| 404 | The task or route does not exist |
| 413 | The request body is too large |
| 500 | Unexpected server error. Details are logged, not returned |

## Architecture

The app uses MVC with a separate service layer:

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
├── controllers/
│   └── task.controller.js   Reads requests and sends responses
├── middlewares/
│   ├── error.middleware.js      Sends every error as JSON
│   └── validate.middleware.js   Checks requests against Zod schemas
├── models/
│   └── task.model.js   Task fields, rules and indexes
├── routes/
│   └── task.routes.js   Maps URLs and methods to controllers
├── services/
│   └── task.service.js   Task logic and database operations
├── tests/           Automated tests
├── utils/
│   ├── ApiError.js       Error with an HTTP status code
│   └── asyncHandler.js   Passes async errors to the error handler
├── validators/
│   └── task.validator.js   Rules for incoming task data
├── server.js       Loads settings, connects to MongoDB, starts the server
├── .env.example    Template for backend/.env
└── package.json    Dependencies and scripts

frontend/
├── index.html      Page structure
├── css/
│   └── style.css   Layout and styling
└── js/
    ├── api.js      Sends requests to the API
    └── app.js      Updates the page and handles events
```

`app.js` and `server.js` are separate so that tests can import the app without opening a port.
