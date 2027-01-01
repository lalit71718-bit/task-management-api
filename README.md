# Task Management REST API

A task manager with a REST API built in Node.js, Express and MongoDB, and a dashboard in vanilla JavaScript. The backend uses MVC with a separate service layer.

![The dashboard, with a form for new tasks beside a filterable task list](docs/screenshot.png)

## Features

- Create, view, edit, complete and delete tasks
- Nearest deadlines first, each with a live countdown
- Search by title, filter by status and priority, sort by date, and page through results
- Request validation that reports every invalid field at once
- One JSON format for all errors, without exposing internal details
- Responsive dashboard with loading, empty and error states
- Automated API tests and a Postman collection

## Tech stack

| Purpose | Technology |
|---|---|
| Runtime | Node.js |
| Web framework | Express 5 |
| Database | MongoDB with Mongoose |
| Validation | Zod |
| Frontend | HTML, CSS, vanilla JavaScript |
| Testing | Jest, Supertest, Postman |

## Getting started

You need Node.js 20.19 or later and a MongoDB server, either local or on MongoDB Atlas.

```bash
git clone https://github.com/lalit71718-bit/task-management-api.git
cd task-management-api/backend
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5000. Express serves the frontend, so it needs no separate server.

### Environment variables

Set these in `backend/.env`, which Git ignores.

| Variable | Description | Example |
|---|---|---|
| `NODE_ENV` | Application mode | `development` |
| `PORT` | Port the server listens on | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/task_management` |

### Scripts

Run these from `backend/`.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the server and restarts it when files change |
| `npm start` | Starts the server with plain Node.js |
| `npm test` | Runs the automated tests in a separate test database |

## API

| Method | Endpoint | Purpose | Success |
|---|---|---|---|
| POST | `/api/tasks` | Create a task | 201 |
| GET | `/api/tasks` | List tasks | 200 |
| GET | `/api/tasks/:id` | Get one task | 200 |
| PUT | `/api/tasks/:id` | Replace a task (fields left out are reset) | 200 |
| PATCH | `/api/tasks/:id/complete` | Change completion status | 200 |
| DELETE | `/api/tasks/:id` | Delete a task | 200 |
| GET | `/api/health` | Check that the server is running | 200 |

### Request bodies

POST and PUT accept these fields:

| Field | Type | Rules |
|---|---|---|
| `title` | text | Required, up to 100 characters |
| `description` | text | Optional, up to 1000 characters |
| `completed` | boolean | Optional, default `false` |
| `priority` | text | `low`, `medium` or `high`, default `medium` |
| `dueDate` | date or date and time | Optional, such as `2027-02-01T18:30:00+05:30`. A date alone means midnight UTC |

PATCH accepts `{ "completed": true }` or `{ "completed": false }`.

### Query parameters for `GET /api/tasks`

All of them are optional and can be combined.

| Parameter | Values | Default |
|---|---|---|
| `search` | Text to find in the title, ignoring case | none |
| `completed` | `true` or `false` | all |
| `priority` | `low`, `medium` or `high` | all |
| `sortBy` | `createdAt`, `dueDate` or `urgency` | `createdAt` |
| `order` | `asc` or `desc` | `desc` |
| `page` | 1 or higher | `1` |
| `limit` | 1 to 100 | `10` |

`urgency` lists pending tasks first with the nearest due date at the top, then tasks without a date, then completed tasks. It ignores `order`. The dashboard uses it by default.

Example: `GET /api/tasks?search=report&completed=false&sortBy=dueDate&order=asc`

### Responses

Successful task requests return `success`, `message` and `data`. Lists also include `pagination`:

```json
{
  "success": true,
  "message": "Tasks retrieved successfully",
  "data": [
    {
      "_id": "6b37be2593f80c42cd8cc2cb",
      "title": "Write report",
      "completed": false,
      "priority": "high",
      "dueDate": "2027-02-01T00:00:00.000Z",
      "createdAt": "2027-01-01T14:54:29.646Z",
      "updatedAt": "2027-01-01T14:54:29.646Z"
    }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

Errors return `success` and `message`. Validation errors also list each field:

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
| 500 | Unexpected server error |

## Architecture

```mermaid
flowchart TD
    A[Frontend] -->|HTTP request| B[Route]
    B --> C[Validation middleware]
    C --> D[Controller]
    D --> E[Service]
    E --> F[Mongoose model]
    F --> G[(MongoDB)]
    D -->|JSON response| A
    C -->|invalid request| H[Error middleware]
    D -->|error| H
    H -->|JSON error| A
```

```text
backend/
├── config/        MongoDB connection
├── controllers/   Read requests and send responses
├── middlewares/   Validation and error handling
├── models/        Task fields, rules and indexes
├── routes/        Map URLs and methods to controllers
├── services/      Task logic and database operations
├── tests/         Automated tests
├── utils/         ApiError and asyncHandler helpers
├── validators/    Zod rules for incoming data
├── app.js         Builds the Express app
└── server.js      Loads settings, connects to MongoDB, starts the server

frontend/
├── index.html     Page structure
├── css/style.css  Layout and styling
└── js/
    ├── api.js     Sends requests to the API
    └── app.js     Updates the page and handles events
```

## Current limits

- There are no user accounts, so anyone who can reach the server can change any task. Add authentication before putting it online.
- Title search scans the tasks instead of using an index, which suits small data sets.
- Sorting by `urgency` happens in memory instead of using an index, which also suits small data sets.
- With `sortBy=dueDate` in ascending order, tasks without a date come first.

## More documentation

- [Testing guide](docs/TESTING.md): automated tests and Postman
- [Backend concepts](docs/CONCEPTS.md): the ideas used and where to find them
- [Interview guide](docs/INTERVIEW_GUIDE.md): questions and answers about the design
