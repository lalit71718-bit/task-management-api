// Full API tests: route, validation, controller, service, model and MongoDB
const os = require('os');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const Task = require('../models/task.model');

// These tests delete data, so they never read MONGODB_URI.
// The fixed name keeps them away from the real database.
const TEST_SERVER = process.env.MONGODB_TEST_SERVER || 'mongodb://127.0.0.1:27017';
const TEST_DATABASE = 'task_management_test';
const MISSING_ID = '000000000000000000000000';

beforeAll(async () => {
  await mongoose.connect(TEST_SERVER, {
    dbName: TEST_DATABASE,
    serverSelectionTimeoutMS: 3000,
    // The MongoDB driver loads os with import(), which Jest blocks, so pass it in
    runtimeAdapters: { os },
  });
});

beforeEach(async () => {
  await Task.deleteMany({});
});

afterAll(async () => {
  // If the connection failed, there is nothing to clean up
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

const errorFields = (response) => response.body.errors.map((error) => error.field);

describe('POST /api/tasks', () => {
  test('creates a task with defaults and saves it', async () => {
    const response = await request(app).post('/api/tasks').send({ title: 'Learn Jest' });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      title: 'Learn Jest',
      completed: false,
      priority: 'medium',
    });
    expect(await Task.countDocuments({ title: 'Learn Jest' })).toBe(1);
  });

  test('reports every invalid field and saves nothing', async () => {
    const response = await request(app)
      .post('/api/tasks')
      .send({ title: ' ', completed: 'yes', priority: 'urgent', dueDate: '2027-02-30' });

    expect(response.status).toBe(400);
    expect(errorFields(response)).toEqual(['title', 'completed', 'priority', 'dueDate']);
    expect(await Task.countDocuments()).toBe(0);
  });

  test('rejects broken JSON', async () => {
    const response = await request(app)
      .post('/api/tasks')
      .set('Content-Type', 'application/json')
      .send('{bad');

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Request body contains invalid JSON');
  });
});

describe('GET /api/tasks', () => {
  beforeEach(async () => {
    await Task.create([
      { title: 'Report one', completed: true, priority: 'high', dueDate: '2027-03-01' },
      { title: 'Report two', priority: 'low', dueDate: '2027-01-01' },
      { title: 'Buy milk (2L)', priority: 'high', dueDate: '2027-02-01' },
    ]);
  });

  const titles = async (query) => {
    const response = await request(app).get(`/api/tasks?${query}`);
    expect(response.status).toBe(200);
    return response.body.data.map((task) => task.title);
  };

  test('searches titles, ignoring case', async () => {
    expect((await titles('search=REPORT')).sort()).toEqual(['Report one', 'Report two']);
  });

  test('treats special characters in a search as plain text', async () => {
    expect(await titles('search=(2L)')).toEqual(['Buy milk (2L)']);
    expect(await titles('search=.')).toEqual([]);
  });

  test('filters by status and priority together', async () => {
    expect(await titles('completed=false&priority=high')).toEqual(['Buy milk (2L)']);
  });

  test('sorts by due date in both directions', async () => {
    const ascending = ['Report two', 'Buy milk (2L)', 'Report one'];

    expect(await titles('sortBy=dueDate&order=asc')).toEqual(ascending);
    expect(await titles('sortBy=dueDate&order=desc')).toEqual([...ascending].reverse());
  });

  test('sorts by urgency: nearest due first, then undated, then completed', async () => {
    await Task.create({ title: 'No date' });

    const expected = ['Report two', 'Buy milk (2L)', 'No date', 'Report one'];

    expect(await titles('sortBy=urgency')).toEqual(expected);
    expect(await titles('sortBy=urgency&limit=2&page=2')).toEqual(expected.slice(2));
    expect(await titles('sortBy=urgency&priority=high')).toEqual([
      'Buy milk (2L)',
      'Report one',
    ]);
  });

  test('returns one page at a time without repeating tasks', async () => {
    const first = await request(app).get('/api/tasks?limit=2&page=1');
    const second = await request(app).get('/api/tasks?limit=2&page=2');
    const ids = [...first.body.data, ...second.body.data].map((task) => task._id);

    expect(first.body.pagination).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
    expect(second.body.data).toHaveLength(1);
    expect(new Set(ids).size).toBe(3);
  });

  test.each(['page=0', 'page=abc', 'limit=101', 'completed=yes', 'sortBy=title', 'order=up'])(
    'rejects ?%s',
    async (query) => {
      const response = await request(app).get(`/api/tasks?${query}`);

      expect(response.status).toBe(400);
      expect(errorFields(response)).toEqual([query.split('=')[0]]);
    }
  );
});

describe('/api/tasks/:id', () => {
  let task;

  beforeEach(async () => {
    task = await Task.create({
      title: 'Original',
      description: 'Details',
      priority: 'high',
    });
  });

  test('GET returns the task', async () => {
    const response = await request(app).get(`/api/tasks/${task.id}`);

    expect(response.status).toBe(200);
    expect(response.body.data.title).toBe('Original');
  });

  test('PUT replaces the task and resets fields that were not sent', async () => {
    const response = await request(app)
      .put(`/api/tasks/${task.id}`)
      .send({ title: 'Changed' });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ title: 'Changed', priority: 'medium' });
    expect(response.body.data).not.toHaveProperty('description');
    expect(response.body.data.createdAt).toBe(task.createdAt.toISOString());
  });

  test('PATCH changes only the completion status', async () => {
    const response = await request(app)
      .patch(`/api/tasks/${task.id}/complete`)
      .send({ completed: true });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      title: 'Original',
      priority: 'high',
      completed: true,
    });
  });

  test('DELETE removes the task', async () => {
    const response = await request(app).delete(`/api/tasks/${task.id}`);

    expect(response.status).toBe(200);
    expect(await Task.findById(task.id)).toBeNull();
  });

  const requests = [
    ['GET', '', undefined],
    ['PUT', '', { title: 'Changed' }],
    ['PATCH', '/complete', { completed: true }],
    ['DELETE', '', undefined],
  ];

  const send = (method, path, body) =>
    request(app)[method.toLowerCase()](`/api/tasks/${path}`).send(body);

  test.each(requests)('%s returns 400 for an invalid ID', async (method, suffix, body) => {
    const response = await send(method, `123${suffix}`, body);

    expect(response.status).toBe(400);
    expect(errorFields(response)).toEqual(['id']);
  });

  test.each(requests)('%s returns 404 for a missing task', async (method, suffix, body) => {
    const response = await send(method, `${MISSING_ID}${suffix}`, body);

    expect(response.status).toBe(404);
  });
});
