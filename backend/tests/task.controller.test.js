// HTTP layer tests: the service is replaced by a mock, so no database is used
jest.mock('../services/task.service', () => ({
  createTask: jest.fn(),
  getTasks: jest.fn(),
  getTaskById: jest.fn(),
  updateTask: jest.fn(),
  updateTaskCompletion: jest.fn(),
  deleteTask: jest.fn(),
}));

const request = require('supertest');
const app = require('../app');
const taskService = require('../services/task.service');

const ID = '507f1f77bcf86cd799439011';

beforeEach(() => {
  jest.resetAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('GET /api/health reports that the server is running', async () => {
  const response = await request(app).get('/api/health');

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ success: true, message: 'Server is running' });
});

test('an unknown route returns 404 as JSON', async () => {
  const response = await request(app).get('/api/nope');

  expect(response.status).toBe(404);
  expect(response.body).toEqual({
    success: false,
    message: 'Route not found: GET /api/nope',
  });
});

test('create passes only cleaned, known fields to the service', async () => {
  taskService.createTask.mockResolvedValue({ _id: ID, title: 'Learn Jest' });

  const response = await request(app)
    .post('/api/tasks')
    .send({ title: '  Learn Jest  ', createdAt: '2000-01-01' });

  expect(response.status).toBe(201);
  expect(response.body.data).toEqual({ _id: ID, title: 'Learn Jest' });
  expect(taskService.createTask).toHaveBeenCalledWith({ title: 'Learn Jest' });
});

test('invalid input never reaches the service', async () => {
  const response = await request(app).post('/api/tasks').send({ title: ' ' });

  expect(response.status).toBe(400);
  expect(taskService.createTask).not.toHaveBeenCalled();
});

test('list converts query text to real types and applies defaults', async () => {
  taskService.getTasks.mockResolvedValue({ tasks: [], pagination: {} });

  await request(app).get('/api/tasks?completed=false&page=2');

  expect(taskService.getTasks).toHaveBeenCalledWith({
    completed: false,
    sortBy: 'createdAt',
    order: 'desc',
    page: 2,
    limit: 10,
  });
});

test('returns 404 when the service finds no task', async () => {
  taskService.getTaskById.mockResolvedValue(null);

  const response = await request(app).get(`/api/tasks/${ID}`);

  expect(response.status).toBe(404);
  expect(response.body).toEqual({ success: false, message: 'Task not found' });
});

test('an unexpected error returns 500 without internal details', async () => {
  // The handler logs the real error, so keep it out of the test output
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  taskService.getTaskById.mockRejectedValue(new Error('secret database detail'));

  const response = await request(app).get(`/api/tasks/${ID}`);

  expect(response.status).toBe(500);
  expect(response.body).toEqual({
    success: false,
    message: 'Internal server error',
  });
  expect(log).toHaveBeenCalled();
});
