# Backend concepts in this project

This guide explains the backend ideas behind the Task Management API and where each one lives in the code.

**Status:** ✅ in the code now, 🔜 planned for the phase shown. Files marked 🔜 do not exist yet.

## The basic idea

The app lets users create, view, update, complete and delete tasks. The browser never talks to the database directly. It sends HTTP requests to the backend, which checks them, applies the rules, reads or writes MongoDB, and replies with JSON.

Each layer has one job (this is the target design):

```mermaid
flowchart TD
    A[Frontend] -->|HTTP request| B[Route: match URL and method]
    B --> C[Validation: reject bad input]
    C --> D[Controller: read request, send response]
    D --> E[Service: business logic]
    E --> F[Model: data shape and database access]
    F --> G[(MongoDB)]
    D -->|JSON response| A
```

## Concept map

| # | Concept | Where | Status |
|---|---|---|---|
| 1 | CommonJS modules | `app.js`, `server.js` | ✅ |
| 2 | Express application setup | `app.js`, `server.js` | ✅ |
| 3 | REST API architecture | `routes/task.routes.js` | ✅ |
| 4 | HTTP methods and status codes | `routes/task.routes.js`, `controllers/task.controller.js`, `middlewares/error.middleware.js` | ✅ |
| 5 | Middleware execution order | `app.js`, `routes/task.routes.js` | ✅ |
| 6 | Request and response objects | `app.js` | ✅ |
| 7 | Async/await | `config/db.js`, `server.js`, `services/`, `controllers/` | ✅ |
| 8 | Promise handling | `utils/asyncHandler.js` | ✅ |
| 9 | MVC architecture | `models/`, `controllers/`, then `frontend/` as the view | ✅ started |
| 10 | Service layer | `services/task.service.js` | ✅ |
| 11 | MongoDB CRUD operations | `services/task.service.js` | ✅ |
| 12 | Mongoose schemas and models | `models/task.model.js` | ✅ |
| 13 | Environment variables | `.env.example`, `server.js` | ✅ |
| 14 | Input validation | `validators/task.validator.js`, `middlewares/validate.middleware.js` | ✅ |
| 15 | Centralized error handling | `middlewares/error.middleware.js`, `utils/ApiError.js` | ✅ |
| 16 | Query parameters | `validators/task.validator.js`, `controllers/task.controller.js` | ✅ |
| 17 | Pagination | `services/task.service.js` | ✅ |
| 18 | Filtering | `services/task.service.js` | ✅ |
| 19 | Sorting | `services/task.service.js` | ✅ |
| 20 | Search | `services/task.service.js` | ✅ |
| 21 | Separation of concerns | Every layer in `backend/` | ✅ |
| 22 | API testing | Postman, Jest, Supertest | 🔜 Phase 9 |

All paths are inside `backend/`, except `frontend/`.

## Node.js and Express

### 1. CommonJS modules

Each file is a module with its own private scope. `module.exports` shares something, and `require()` loads it.

```js
module.exports = app;          // app.js
const app = require('./app');  // server.js
```

`./` means a local file. Without it, Node looks for a built-in module or an installed package.

### 2. Express application setup

`app.js` builds the app, and `server.js` starts it. Because they are separate, tests can import the app without opening a port.

### 5. Middleware and its order

Middleware is a function that runs between receiving a request and sending the response. Express runs middleware and routes from top to bottom, so order matters.

```js
app.use(express.json());             // runs first and fills req.body
app.get('/api/health', handler);     // runs after it
```

A middleware must either send a response or call `next()`. If it does neither, the request hangs.

### 6. Request and response objects

| Code | Meaning |
|---|---|
| `req.params` | Values from the URL path, such as `:id` |
| `req.query` | Values after `?` in the URL |
| `req.body` | Parsed request body |
| `res.status(201)` | Sets the status code |
| `res.json(data)` | Sends data as JSON |

### 7 and 8. Async/await and promises

Database calls take time. They return a promise, which is a value that arrives later. `await` pauses only the current function, so Node can serve other requests in the meantime.

If a promise rejects, `await` throws an error that must reach the error handler. Express 5 forwards errors from async handlers automatically. This project still uses a small `asyncHandler` helper to show how that works.

### 13. Environment variables

Settings that differ between machines, and secrets, stay outside the code in `.env`. dotenv loads them into `process.env`. Every value is a string. `.env` is never committed, while `.env.example` shows which values are needed.

## REST and HTTP

### 3. REST

The URL names a resource, and the HTTP method says what to do with it. Each request carries everything the server needs, so the server keeps no memory of earlier requests.

### 4. Methods and status codes

| Method | Use | Same result if repeated? |
|---|---|---|
| GET | Read | Yes |
| POST | Create | No, it creates another |
| PUT | Replace the whole resource | Yes |
| PATCH | Change part of it | Depends on the change |
| DELETE | Remove | Yes, it stays removed |

| Code | Meaning |
|---|---|
| 200 | Success |
| 201 | Created |
| 400 | The client sent something invalid |
| 404 | Not found |
| 500 | Unexpected server error |

## Architecture

### 9. MVC

MVC splits an app into Model (data), View (what the user sees) and Controller (connects them). Here the view is a separate frontend, and the API returns JSON.

### 10. Service layer

Services hold the business logic, and controllers only handle HTTP. The logic can then be tested or reused without a request object.

### 21. Separation of concerns

Each file has one reason to change. If search breaks, look in the service. If a status code is wrong, look in the controller.

## Database

### 11. CRUD

Create, Read, Update and Delete are the four basic data operations. They match POST, GET, PUT/PATCH and DELETE.

### 12. Mongoose

| Term | Meaning |
|---|---|
| Document | One record in MongoDB, similar to a JSON object |
| Collection | A group of documents |
| Schema | Rules for a document: fields, types, defaults |
| Model | The object built from a schema and used to query a collection |
| Timestamps | `createdAt` and `updatedAt`, maintained by Mongoose |
| Index | A sorted lookup structure: faster reads, but slower writes and more storage |

MongoDB does not require a fixed structure by default. Mongoose adds one in the application, so every task has a predictable shape.

## Validation and errors

### 14. Input validation

Never trust client input. Zod checks the request before it reaches the controller, and the Mongoose schema is a second check before saving.

### 15. Centralized error handling

One middleware turns every error into the same JSON format and hides internal details in production.

| Term | Role |
|---|---|
| `try/catch` | Catches an error in one block of code |
| `next(error)` | Passes an error to Express's error handling |
| Error middleware | Has four parameters, `(err, req, res, next)`, and sends the error response |
| Custom error class | An error that also carries a status code |
| Status code | Tells the client what kind of result it got |

## Working with lists

### 16 to 20. Query parameters, pagination, filtering, sorting and search

One endpoint handles all of these through the query string:

```text
GET /api/tasks?search=report&completed=false&priority=high&sortBy=dueDate&order=asc&page=2&limit=10
```

| Feature | Idea |
|---|---|
| Search | Match part of the title |
| Filtering | Keep only tasks with a given status or priority |
| Sorting | Order by `createdAt` or `dueDate` |
| Pagination | Return one page at a time: `skip = (page - 1) * limit` |

For page 2 with a limit of 10, the database skips 10 tasks and returns the next 10.

## Testing

### 22. API testing

Postman is for trying endpoints by hand. Jest and Supertest check them automatically. Automated tests use a separate database, so they never touch real data.
