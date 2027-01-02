# Task Management REST API

A task manager with a REST API built in Node.js, Express and MongoDB, and a dashboard in vanilla JavaScript. The backend uses MVC with a separate service layer.

**Live demo:** https://task-management-api-ecru.vercel.app

The demo has no login, so everyone shares the same tasks. Please don't enter private information.

![The dashboard, with a form for new tasks beside a filterable task list](docs/screenshot.png)

**New to these ideas?** Start with the [concept notes in simple words](#concept-notes-in-simple-words).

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
| Hosting | Vercel, MongoDB Atlas |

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

## Deployment

The live demo runs on Vercel, with its data in MongoDB Atlas.

| File | Purpose |
|---|---|
| `vercel.json` | Serves `frontend/` as the website and sends `/api/...` requests to the function |
| `api/index.js` | Connects to MongoDB, reuses that connection, and passes each request to the Express app |
| `package.json` (root) | Installs the backend packages and sets the Node.js version |

To deploy your own copy:

1. Create a MongoDB Atlas cluster and a database user with read and write access.
2. In Atlas, allow access from `0.0.0.0/0`, because Vercel's addresses change. Use a strong database password.
3. From the project root, link the project, add your connection string, and deploy:

```bash
npx vercel link
npx vercel env add MONGODB_URI production
npx vercel --prod
```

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

## Concept notes in simple words

Short notes on the ideas used in this project, and where to see each one.

### The big picture: a restaurant

| Restaurant | This project | Its job |
|---|---|---|
| Customer | Frontend | Asks for something |
| Menu | Routes | Lists what you can ask for |
| Person checking the order | Validation | Stops orders that make no sense |
| Waiter | Controller | Takes the order and brings back the result |
| Chef | Service | Does the real work |
| Storeroom rules | Model | Decide what can be stored, and in what form |
| Storeroom | MongoDB | Keeps everything |

The waiter does not cook, and the chef does not talk to customers. Each part has one job. This is called **separation of concerns**.

### Node.js and Express

| Concept | In simple words | Where |
|---|---|---|
| Node.js | Runs JavaScript outside the browser, such as on a server | `backend/` |
| Express | A tool that makes it easy to receive requests and send responses | `app.js` |
| Module | One file that shares code using `module.exports`, and other files load it with `require` | Every backend file |
| Middleware | A checkpoint that a request passes through. It can stop the request or let it continue with `next()` | `middlewares/` |
| `req` and `res` | `req` is what the client sent. `res` is what you send back | `controllers/` |
| `async` and `await` | Wait for slow work, such as a database call, while Node serves other requests | `controllers/`, `services/` |
| Environment variables | Settings and secrets kept outside the code | `.env.example` |

### REST API

An **API** lets two programs talk to each other. In a **REST** API, the URL says *what* you want and the method says *what to do* with it.

| Method | Meaning | Example |
|---|---|---|
| GET | Read | Show my tasks |
| POST | Create | Add a task |
| PUT | Replace everything | Save the edited task |
| PATCH | Change one part | Tick a task as done |
| DELETE | Remove | Delete a task |

| Status code | Meaning |
|---|---|
| 200 | It worked |
| 201 | Something new was created |
| 400 | The client sent something wrong |
| 404 | It does not exist |
| 500 | The server had a problem |

### Database

| Concept | In simple words | Where |
|---|---|---|
| Document | One saved record, such as one task | MongoDB |
| Collection | A group of records, such as all tasks | MongoDB |
| Schema | The rules for a record: which fields, which types | `models/task.model.js` |
| Model | The tool built from the schema to save and find records | `models/task.model.js` |
| CRUD | Create, Read, Update, Delete: the four basic actions | `services/task.service.js` |
| Index | Like the index of a book: finds things without reading every page, but takes space and must be kept up to date | `models/task.model.js` |

### Checking input and handling errors

| Concept | In simple words | Where |
|---|---|---|
| Validation | Check the data before using it. Never trust what the client sends | `validators/`, `middlewares/` |
| `ApiError` | An error that also carries a status code | `utils/ApiError.js` |
| `asyncHandler` | Catches errors from async functions and passes them on | `utils/asyncHandler.js` |
| Central error handler | One place that turns every error into the same JSON format | `middlewares/error.middleware.js` |

### Showing a list of tasks

| Concept | In simple words | Where |
|---|---|---|
| Search | Find titles that contain some text | `services/task.service.js` |
| Filter | Keep only some tasks, such as pending ones | `services/task.service.js` |
| Sort | Put tasks in order, such as nearest deadline first | `services/task.service.js` |
| Pagination | Send one page at a time, not everything. Page 3 with 10 per page skips the first 20 tasks | `services/task.service.js` |
| Aggregation | Steps that MongoDB runs one after another. Used to put the nearest deadline first | `services/task.service.js` |

### Frontend

| Concept | In simple words | Where |
|---|---|---|
| `fetch` | Sends a request from the browser to the API | `js/api.js` |
| Event delegation | One listener on the whole list handles the buttons on every card | `js/app.js` |
| Debouncing | Wait until typing stops, then search once | `js/app.js` |
| Preventing XSS | Show user text as plain text, so code typed in a title never runs | `js/app.js` |
| Countdown | Due time minus the current time, worked out again every second | `js/app.js` |
| UTC | One standard time used for saving dates. The page shows them in your local time | `js/app.js` |

### Testing

| Concept | In simple words | Where |
|---|---|---|
| Automated test | Code that checks your code | `tests/` |
| Mock | A fake version of a part, so you can test the rest alone | `tests/task.controller.test.js` |
| Test database | A separate database, so tests never touch real tasks | `tests/task.api.test.js` |

### One request from start to finish

You tick a task as completed:

1. The browser sends `PATCH /api/tasks/:id/complete` with `{ "completed": true }`.
2. The **route** matches the URL and method.
3. **Validation** checks the ID and the value.
4. The **controller** passes them to the service.
5. The **service** updates the task through the **model**.
6. **MongoDB** saves the change.
7. The **controller** sends back status 200 and the updated task.
8. The page shows a message and reloads the list.

If a step fails, the **error handler** sends a clear message instead.

## Current limits

- There are no user accounts, so anyone who can reach the server, including the live demo, can change any task. Add authentication before storing real data.
- Title search scans the tasks instead of using an index, which suits small data sets.
- Sorting by `urgency` happens in memory instead of using an index, which also suits small data sets.
- With `sortBy=dueDate` in ascending order, tasks without a date come first.

## More documentation

- [Testing guide](docs/TESTING.md): automated tests and Postman
- [Backend concepts](docs/CONCEPTS.md): the same ideas in more detail, with code
- [Interview guide](docs/INTERVIEW_GUIDE.md): questions and answers about the design
