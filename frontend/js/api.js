// All communication with the backend happens in this file.
const BASE_URL = '/api/tasks';

const request = async (path = '', options = {}) => {
  let response;

  try {
    response = await fetch(`${BASE_URL}${path}`, options);
  } catch {
    throw new Error('Cannot reach the server. Check that it is running.');
  }

  // If the body is not JSON, continue with null instead of crashing
  const body = await response.json().catch(() => null);

  // fetch only rejects on network failure, so check for 4xx and 5xx here
  if (!response.ok || !body) {
    const error = new Error(body?.message ?? 'The server sent an unexpected response.');
    error.fieldErrors = body?.errors ?? [];
    throw error;
  }

  return body;
};

const sendJson = (method, path, data) =>
  request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

export const getTasks = (query) => {
  // Leave out empty values, so "All" sends no filter
  const entries = Object.entries(query).filter(([, value]) => value !== '');
  return request(`?${new URLSearchParams(entries)}`);
};

export const createTask = (task) => sendJson('POST', '', task);

export const updateTask = (id, task) => sendJson('PUT', `/${id}`, task);

export const setTaskCompleted = (id, completed) =>
  sendJson('PATCH', `/${id}/complete`, { completed });

export const deleteTask = (id) => request(`/${id}`, { method: 'DELETE' });
