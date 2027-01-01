import * as api from './api.js';

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 300;
const NOTIFICATION_MS = 4000;
const SECOND_MS = 1000;
const DAY_MS = 24 * 60 * 60 * SECOND_MS;

const byId = (id) => document.getElementById(id);

const searchInput = byId('search');
const statusFilter = byId('status-filter');
const priorityFilter = byId('priority-filter');
const sortSelect = byId('sort');
const summary = byId('summary');
const taskList = byId('task-list');
const createForm = byId('create-form');
const editForm = byId('edit-form');
const editDialog = byId('edit-dialog');
const deleteForm = byId('delete-form');
const deleteDialog = byId('delete-dialog');

// What the page currently shows
let tasks = [];
let page = 1;
let selectedTask = null; // the task being edited or deleted
let latestRequest = 0;

/* ---------- Helpers ---------- */

const notify = (message, type = 'success') => {
  const element = document.createElement('p');
  element.className = `notification ${type}`;
  element.textContent = message;
  byId('notifications').append(element);
  setTimeout(() => element.remove(), NOTIFICATION_MS);
};

// The database stores UTC. The page shows the viewer's local time.
const formatDate = (isoDate) =>
  new Date(isoDate).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

// A datetime-local input needs local time written as 2027-02-01T18:30
const toInputValue = (isoDate) => {
  const date = new Date(isoDate);
  const offsetMs = date.getTimezoneOffset() * 60 * SECOND_MS;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

// Example: 93784000 becomes "1d 2h 3m 4s"
const formatDuration = (milliseconds) => {
  const seconds = Math.floor(milliseconds / SECOND_MS);
  const parts = [
    [Math.floor(seconds / 86400), 'd'],
    [Math.floor(seconds / 3600) % 24, 'h'],
    [Math.floor(seconds / 60) % 60, 'm'],
    [seconds % 60, 's'],
  ];

  // Skip leading zeros, so 5 minutes is "5m 0s" and not "0d 0h 5m 0s"
  const first = parts.findIndex(([value]) => value > 0);
  return parts
    .slice(first === -1 ? 3 : first)
    .map(([value, unit]) => `${value}${unit}`)
    .join(' ');
};

const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

/* ---------- Task list ---------- */

const updateCountdown = (element, task) => {
  const countdown = element.querySelector('.task-countdown');
  countdown.hidden = task.completed || !task.dueDate;
  if (countdown.hidden) return;

  const remaining = new Date(task.dueDate).getTime() - Date.now();
  const overdue = remaining < 0;
  const duration = formatDuration(Math.abs(remaining));

  countdown.textContent = overdue ? `Overdue by ${duration}` : `${duration} left`;
  countdown.classList.toggle('overdue', overdue);
  countdown.classList.toggle('soon', !overdue && remaining < DAY_MS);
};

const createTaskElement = (task) => {
  const element = byId('task-template').content.firstElementChild.cloneNode(true);
  const find = (selector) => element.querySelector(selector);

  element.dataset.id = task._id;
  element.classList.toggle('completed', task.completed);

  const toggle = find('.task-toggle');
  toggle.checked = task.completed;
  toggle.setAttribute('aria-label', `Completed: ${task.title}`);

  // textContent shows user input as plain text, so HTML in a title never runs
  find('.task-title').textContent = task.title;
  find('.task-description').textContent = task.description ?? '';
  find('.task-priority').textContent = `${capitalize(task.priority)} priority`;
  find('.task-priority').classList.add(task.priority);

  if (task.dueDate) {
    find('.task-due').textContent = `Due: ${formatDate(task.dueDate)}`;
  }

  updateCountdown(element, task);

  return element;
};

const hasFilters = () =>
  Boolean(searchInput.value.trim() || statusFilter.value || priorityFilter.value);

const renderTasks = (pagination) => {
  const { total, totalPages } = pagination;

  taskList.replaceChildren(...tasks.map(createTaskElement));
  summary.textContent = total === 1 ? '1 task' : `${total} tasks`;

  byId('empty').hidden = total > 0;
  byId('empty-text').textContent = hasFilters()
    ? 'No tasks match your search and filters.'
    : 'You have no tasks yet. Add your first one with the New task form.';
  byId('clear-filters').hidden = !hasFilters();

  byId('pagination').hidden = totalPages <= 1;
  byId('page-info').textContent = `Page ${page} of ${totalPages}`;
  byId('previous-page').disabled = page <= 1;
  byId('next-page').disabled = page >= totalPages;
};

const loadTasks = async () => {
  latestRequest += 1;
  const thisRequest = latestRequest;
  const [sortBy, order] = sortSelect.value.split(':');

  summary.textContent = 'Loading tasks…';
  summary.classList.add('loading');
  taskList.setAttribute('aria-busy', 'true');
  byId('list-error').hidden = true;
  byId('previous-page').disabled = true;
  byId('next-page').disabled = true;

  try {
    const { data, pagination } = await api.getTasks({
      search: searchInput.value.trim(),
      completed: statusFilter.value,
      priority: priorityFilter.value,
      sortBy,
      order,
      page,
      limit: PAGE_SIZE,
    });

    // A newer request has started, so this answer is out of date
    if (thisRequest !== latestRequest) return;

    // Deleting the last task on a page leaves it empty, so step back
    if (page > pagination.totalPages && pagination.totalPages > 0) {
      page = pagination.totalPages;
      await loadTasks();
      return;
    }

    tasks = data;
    renderTasks(pagination);
  } catch (error) {
    if (thisRequest !== latestRequest) return;

    tasks = [];
    taskList.replaceChildren();
    summary.textContent = '';
    byId('empty').hidden = true;
    byId('pagination').hidden = true;
    byId('list-error-text').textContent = `Could not load tasks. ${error.message}`;
    byId('list-error').hidden = false;
  } finally {
    if (thisRequest === latestRequest) {
      summary.classList.remove('loading');
      taskList.removeAttribute('aria-busy');
    }
  }
};

const loadFirstPage = () => {
  page = 1;
  return loadTasks();
};

/* ---------- Forms ---------- */

// Empty optional fields become undefined, which JSON.stringify leaves out
const readTaskForm = (form) => {
  const values = Object.fromEntries(new FormData(form));

  return {
    title: values.title,
    description: values.description || undefined,
    priority: values.priority,
    // The input gives local time, and toISOString converts it to UTC
    dueDate: values.dueDate ? new Date(values.dueDate).toISOString() : undefined,
  };
};

const clearErrors = (form) => {
  form.querySelectorAll('.field-error, .form-error').forEach((element) => {
    element.textContent = '';
  });
  form.querySelectorAll('[aria-invalid]').forEach((element) => {
    element.removeAttribute('aria-invalid');
  });
};

const showErrors = (form, error) => {
  const fieldErrors = error.fieldErrors ?? [];

  for (const { field, message } of fieldErrors) {
    const errorElement = form.querySelector(`[data-error-for="${field}"]`);

    if (errorElement) {
      errorElement.textContent = message;
      form.elements[field].setAttribute('aria-invalid', 'true');
    }
  }

  if (fieldErrors.length === 0) {
    form.querySelector('.form-error').textContent = error.message;
  }
};

// Shared by all forms: blocks double submits and shows errors in the form
const submitForm = async (form, action) => {
  const button = form.querySelector('[type="submit"]');

  clearErrors(form);
  button.disabled = true;

  try {
    const { message } = await action();
    notify(message);
    return true;
  } catch (error) {
    showErrors(form, error);
    return false;
  } finally {
    button.disabled = false;
  }
};

createForm.addEventListener('submit', async (event) => {
  event.preventDefault(); // stop the browser from reloading the page

  const created = await submitForm(createForm, () =>
    api.createTask(readTaskForm(createForm))
  );

  if (created) {
    createForm.reset();
    createForm.elements.title.focus();
    loadFirstPage();
  }
});

editForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  // PUT replaces the whole task, so send completed too or it would be reset
  const updated = await submitForm(editForm, () =>
    api.updateTask(selectedTask._id, {
      ...readTaskForm(editForm),
      completed: selectedTask.completed,
    })
  );

  if (updated) {
    editDialog.close();
    loadTasks();
  }
});

deleteForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const deleted = await submitForm(deleteForm, () =>
    api.deleteTask(selectedTask._id)
  );

  if (deleted) {
    deleteDialog.close();
    loadTasks();
  }
});

document.querySelectorAll('[data-close]').forEach((button) => {
  button.addEventListener('click', () => button.closest('dialog').close());
});

/* ---------- Task card actions ---------- */

const openEditDialog = (task) => {
  const { elements } = editForm;

  selectedTask = task;
  clearErrors(editForm);
  elements.title.value = task.title;
  elements.description.value = task.description ?? '';
  elements.priority.value = task.priority;
  elements.dueDate.value = task.dueDate ? toInputValue(task.dueDate) : '';
  editDialog.showModal();
};

const openDeleteDialog = (task) => {
  selectedTask = task;
  clearErrors(deleteForm);
  byId('delete-text').textContent = `“${task.title}” will be permanently deleted.`;
  deleteDialog.showModal();
};

const findTask = (element) => {
  const { id } = element.closest('.task').dataset;
  return tasks.find((task) => task._id === id);
};

// One listener on the list handles every card, including ones added later
taskList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;

  const task = findTask(button);

  if (button.dataset.action === 'edit') {
    openEditDialog(task);
  } else {
    openDeleteDialog(task);
  }
});

taskList.addEventListener('change', async (event) => {
  const toggle = event.target;
  const task = findTask(toggle);
  toggle.disabled = true;

  try {
    const { message } = await api.setTaskCompleted(task._id, toggle.checked);
    notify(message);
  } catch (error) {
    notify(error.message, 'error');
  }

  // Reload either way, so the page shows what the database really holds
  await loadTasks();
  taskList.querySelector(`[data-id="${task._id}"] .task-toggle`)?.focus();
});

/* ---------- Search, filters, sorting and pages ---------- */

let searchTimer;

// Wait until typing pauses instead of sending a request for every key
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadFirstPage, SEARCH_DELAY_MS);
});

[statusFilter, priorityFilter, sortSelect].forEach((select) => {
  select.addEventListener('change', loadFirstPage);
});

byId('clear-filters').addEventListener('click', () => {
  searchInput.value = '';
  statusFilter.value = '';
  priorityFilter.value = '';
  loadFirstPage();
});

byId('previous-page').addEventListener('click', () => {
  page -= 1;
  loadTasks();
});

byId('next-page').addEventListener('click', () => {
  page += 1;
  loadTasks();
});

byId('retry').addEventListener('click', loadTasks);

// One timer updates every countdown on the page
setInterval(() => {
  for (const element of taskList.children) {
    updateCountdown(element, findTask(element));
  }
}, SECOND_MS);

loadTasks();
