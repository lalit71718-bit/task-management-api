# Interview guide

Questions an interviewer could ask about this project, with short answers based on the real code. Practise saying them in your own words, with the file open beside you.

## Project overview

**1. Describe this project in under a minute.**
It is a task manager with a REST API built in Node.js, Express and MongoDB, plus a vanilla JavaScript frontend. Users can create, edit, complete, delete, search, filter, sort and page through tasks. The backend has separate layers for routes, validation, controllers, services and models, and it has automated tests.

**2. What happens when a user clicks "Add task"?**
`app.js` in the frontend reads the form, and `api.js` sends `POST /api/tasks` with JSON. Express parses the body, the router matches the path, and `validate` checks it with Zod. The controller calls the service, the service calls `Task.create()`, and MongoDB stores it. The controller returns 201, and the page shows a notification and reloads the list.

**3. What was a difficult bug you solved?**
The database tests failed only inside Jest, with an error about a missing `driver` field. The MongoDB driver loads Node's `os` module with a dynamic `import()`, which Jest blocks by default. I passed `os` in through the driver's `runtimeAdapters` option in the test file, so the app code did not change.

**4. What would you improve next?**
Add user accounts so each person sees only their own tasks, rate limiting, a better search index, cursor pagination for large data, and a health check that also reports the database.

## Architecture

**5. Why separate routes, controllers, services and models?**
Each has one reason to change. Routes map URLs, controllers handle HTTP, services hold logic, and models define data. This makes bugs easier to locate and each part easier to test.

**6. Is this MVC?**
Yes, with an added service layer. The model is in `models/`, the controller is in `controllers/`, and the separate frontend acts as the view. The API itself returns JSON.

**7. Why add a service layer? Is it overkill here?**
Most functions in `task.service.js` are short, so a tiny app could manage without it. It pays off in `getTasks`, which builds the filter, sort and pagination, and it let me test controllers with a mocked service.

**8. Why does the service return `null` instead of sending a 404?**
A service should not know about HTTP. It reports that nothing was found, and the controller decides that this means 404.

**9. Why are `app.js` and `server.js` separate?**
`app.js` builds the app. `server.js` loads settings, connects to MongoDB and opens the port. Tests can import the app without starting a real server.

## Node.js and async code

**10. What is the difference between CommonJS and ES modules?**
CommonJS uses `require` and `module.exports`, and the backend uses it. ES modules use `import` and `export`, and the frontend uses them in the browser.

**11. What does `await` do? Does it block the server?**
It pauses only the current async function until a promise settles. Node can handle other requests in the meantime.

**12. Where do you use `Promise.all`, and why?**
In `getTasks`. Finding the page of tasks and counting all matches do not depend on each other, so they run at the same time.

**13. Why must dotenv load before the other files?**
A file that reads `process.env` while it loads would get `undefined`. `server.js` loads dotenv first to avoid that.

**14. What type are environment variables?**
Always strings. `process.env.PORT === 5000` is false.

**15. What is the difference between `dependencies` and `devDependencies`?**
The app needs `dependencies` to run. `devDependencies`, such as Jest and nodemon, are only for development and can be skipped with `npm install --omit=dev`.

**16. Why commit `package-lock.json`?**
It records the exact version of every package, so everyone gets the same install. `npm ci` uses it directly.

## Express

**17. What is middleware?**
A function that runs between receiving a request and sending the response. It must send a response or call `next()`, otherwise the request hangs.

**18. Why does middleware order matter?**
Express runs it from top to bottom. `express.json()` must run before the routes that need a body, and the error handler must come after all routes.

**19. What is the difference between `app.use()` and `app.get()`?**
`app.use()` runs for every method and matches the start of a path. `app.get()` runs only for GET requests on a matching path.

**20. What is the difference between `req.params`, `req.query` and `req.body`?**
`params` come from the path, such as `:id`. `query` comes after the `?`. `body` is the data sent with the request.

**21. Why do controllers read `req.validated`?**
It holds the cleaned and converted data. Express 5 also does not allow overwriting `req.query`, so the results need their own place.

**22. Why is there no CORS setup?**
Express serves the frontend, so the page and the API share one origin. If the frontend moved to another domain, I would add CORS and allow only that domain.

## REST and HTTP

**23. What makes this API RESTful?**
URLs name resources, HTTP methods describe actions, status codes describe results, and the server keeps no session between requests.

**24. What is the difference between PUT and PATCH here?**
PUT replaces the whole task, so fields left out are reset. PATCH changes only the completion status.

**25. What does idempotent mean?**
Repeating a request leaves the server in the same state as sending it once. GET, PUT and DELETE are idempotent. POST is not, because it creates another task each time.

**26. Why does an invalid ID return 400 but an unknown ID return 404?**
`123` can never be a valid ID, so the request itself is wrong. A well-formed ID that matches nothing is a valid request for something that does not exist.

**27. Why does an empty page return 200 instead of 404?**
The task list exists. That page of it is simply empty.

## MongoDB and Mongoose

**28. What is the difference between a schema, a model and a document?**
A schema is the set of rules, a model is the object used to run queries, and a document is one stored record.

**29. Why use Mongoose instead of only the MongoDB driver?**
It adds a schema, type casting, defaults, validation and timestamps. The cost is an extra layer to learn and a little overhead.

**30. Why validate in both Zod and Mongoose?**
Zod protects the API and gives clear messages before any logic runs. Mongoose protects the database even when data comes from elsewhere, such as a script.

**31. Do Mongoose validators run on updates?**
Not by default for methods such as `findByIdAndUpdate()`. I pass `runValidators: true` there. PUT uses `save()`, which always validates.

**32. Which indexes did you add, and why?**
One for newest first, one for status plus newest first, and one for due date. Each matches a query the list runs. I checked with `explain()` that MongoDB uses them for those sorts. The `urgency` sort is different: it sorts by a calculated field, so it happens in memory.

**33. Why not index every field?**
Every index uses storage and must be updated on each write. `priority` has only three values, so an index on it alone would narrow results very little.

**34. What happens if MongoDB goes down while the server is running?**
The server stays up. Requests fail after about five seconds with a 500, the details go to the log, and Mongoose reconnects when the database returns.

**35. Why connect to MongoDB before calling `app.listen()`?**
So the API never accepts requests it cannot serve. If the first connection fails, the process logs the reason and exits with code 1.

## Search, filtering, sorting and pagination

**36. How does pagination work?**
`skip = (page - 1) * limit`, then `limit` sets how many to return. The total count gives the number of pages.

**37. Why include `_id` in the sort?**
Tasks with equal dates have no guaranteed order, so one could appear on two pages or on none. `_id` is unique and makes the order stable.

**38. What is wrong with `skip` on large data?**
MongoDB still walks past every skipped entry, so deep pages get slower. Cursor pagination, "tasks after this one", avoids that.

**39. Why escape the search text?**
It is used in a regular expression. Without escaping, `.` matches any character and `(` causes an error. A crafted pattern could also be very slow.

**40. Can the search use an index?**
Not efficiently. It looks for text anywhere in the title, and a normal index only helps when the start of the value is known. A larger app would use a dedicated search index.

**41. What is the bug in `Boolean(req.query.completed)`?**
The query value is text, and `Boolean("false")` is `true`. I accept only `"true"` or `"false"` and convert by comparison.

**42. How does the "nearest due first" sort work?**
`sortBy=urgency` runs an aggregation. It adds a temporary field that marks tasks without a due date, then sorts by completed, that field and the due date. A plain ascending sort would put tasks without a date first.

**43. Why limit the page size to 100?**
Otherwise one request could ask for every task and overload the server.

## Errors and validation

**44. How does centralized error handling work?**
Every error reaches `errorHandler` through `next(error)`. It maps known errors to the right status, turns anything unknown into a generic 500, and always returns the same JSON shape.

**45. How does Express recognise an error handler?**
By its four parameters: `(err, req, res, next)`. That is why `next` must stay even if it looks unused.

**46. Why create an `ApiError` class?**
A normal `Error` has no status code. `ApiError` carries the status, a safe message and an optional list of field errors.

**47. Is `asyncHandler` needed in Express 5?**
No. Express 5 forwards errors from async handlers automatically, while Express 4 did not. I kept it because it shows the mechanism and is common in existing codebases.

**48. Why hide the details of 500 errors?**
Stack traces and database messages can reveal file paths and internal structure. The full error goes to the server log instead.

**49. Why does `validate` return a function?**
It is called once per route with that route's schemas, and it returns the middleware Express runs. One function then works for every route.

## Security

**50. How do you protect secrets?**
They live in `.env`, which Git ignores. `.env.example` shows the variable names without real secrets. The startup log prints only the database host and name, never the full connection string.

**51. How does the app prevent XSS?**
The frontend inserts user text with `textContent`, so HTML in a title is shown as plain text and never runs.

**52. What stops a client from setting `createdAt` or `_id`?**
Zod removes every field that is not in the schema before the data reaches the service.

**53. Is this API ready for public use?**
Not yet. It has no login, so anyone who can reach it can change any task. It would also need rate limiting, HTTPS and monitoring.

## Frontend and testing

**54. Why check `response.ok` after `fetch`?**
`fetch` rejects only when no response arrives. A 400 or 500 still counts as a response, so the code must check it.

**55. What is debouncing, and where is it used?**
Waiting until an action pauses before reacting. The search waits 300 ms after the last key, so fast typing sends one request.

**56. How do you handle search responses that arrive out of order?**
Each request gets a number. If a newer request has started, the older answer is ignored.

**57. How does the countdown work, and why is it not on the server?**
One timer runs each second and compares each due date with the current time. The server only stores the date. Sending a changing countdown from it would need constant requests.

**58. How do you handle time zones?**
The browser converts the chosen local time to UTC before sending it, MongoDB stores UTC, and the page converts it back to local time for display.

**59. What is the difference between your two test files?**
`task.controller.test.js` mocks the service and tests the HTTP layer without a database. `task.api.test.js` tests the whole path, including MongoDB.

**60. How do the tests avoid real data?**
They never read `MONGODB_URI`. They always use a database named `task_management_test` and delete it afterwards.

**61. How do you know the tests are useful?**
I added deliberate bugs to copies of the code, such as wrong pagination maths, and confirmed that the tests failed.
