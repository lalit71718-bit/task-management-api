# Testing guide

There are two ways to test this API: automatically with Jest, or by hand with Postman.

## Automated tests

Start MongoDB locally, then run:

```bash
cd backend
npm test
```

| File | What it tests | Needs MongoDB? |
|---|---|---|
| `tests/task.controller.test.js` | Routes, validation, controllers and error handling, with a mocked service | No |
| `tests/task.api.test.js` | The whole API, from the HTTP request to the database | Yes |

### How the real data stays safe

- The tests never read `MONGODB_URI`.
- They always use a separate database named `task_management_test`, which is deleted afterwards.
- To use another MongoDB server, set `MONGODB_TEST_SERVER`. The database name stays the same.

Supertest imports `app.js` directly, so the server does not need to be running.

## Postman

### Import the collection

1. In Postman, choose **Import** and select `docs/task-management.postman_collection.json`.
2. Start the API with `npm run dev` from `backend/`.
3. Open the collection and choose **Run** to send every request in order.

**Create task** saves the new ID in the `taskId` variable, and later requests use it as `{{taskId}}`. A full run creates one task and deletes it at the end. If your server uses another port, change the `baseUrl` variable.

### Requests and expected responses

IDs and dates will differ on your machine.

#### Create a task: `POST /api/tasks` → 201

```json
{
  "title": "Write report",
  "description": "First quarter summary",
  "priority": "high",
  "dueDate": "2027-02-01"
}
```

Response:

```json
{
  "success": true,
  "message": "Task created successfully",
  "data": {
    "title": "Write report",
    "description": "First quarter summary",
    "completed": false,
    "priority": "high",
    "dueDate": "2027-02-01T00:00:00.000Z",
    "_id": "6b37be2593f80c42cd8cc2cb",
    "createdAt": "2027-01-01T14:54:29.646Z",
    "updatedAt": "2027-01-01T14:54:29.646Z"
  }
}
```

#### Other successful requests → 200

Single-task responses have the same shape as above, with these messages:

| Request | Body | `message` |
|---|---|---|
| `GET /api/tasks/{{taskId}}` | none | Task retrieved successfully |
| `PUT /api/tasks/{{taskId}}` | `{ "title": "Write final report" }` | Task updated successfully |
| `PATCH /api/tasks/{{taskId}}/complete` | `{ "completed": true }` | Task marked as completed |
| `DELETE /api/tasks/{{taskId}}` | none | Task deleted successfully |

PUT replaces the task, so fields left out of the body are reset.

#### List tasks: `GET /api/tasks` → 200

```json
{
  "success": true,
  "message": "Tasks retrieved successfully",
  "data": [],
  "pagination": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 }
}
```

| Goal | Request |
|---|---|
| Search | `GET /api/tasks?search=report` |
| Filter | `GET /api/tasks?completed=false&priority=high` |
| Sort | `GET /api/tasks?sortBy=dueDate&order=asc` |
| Paginate | `GET /api/tasks?page=2&limit=5` |

#### Errors

| Case | Request | Status | `message` |
|---|---|---|---|
| Invalid body | `POST /api/tasks` with `{ "title": " ", "priority": "urgent" }` | 400 | Validation failed |
| Broken JSON | `POST /api/tasks` with `{ "title": ` | 400 | Request body contains invalid JSON |
| Invalid query | `GET /api/tasks?page=abc` | 400 | Validation failed |
| Invalid ID | `GET /api/tasks/123` | 400 | Validation failed |
| Missing task | `GET /api/tasks/000000000000000000000000` | 404 | Task not found |
| Unknown route | `GET /api/nope` | 404 | Route not found: GET /api/nope |

Response for the invalid body:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "title", "message": "Title is required" },
    { "field": "priority", "message": "Priority must be low, medium or high" }
  ]
}
```
