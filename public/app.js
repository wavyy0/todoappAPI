const taskForm = document.getElementById('taskForm');
const tasksGrid = document.getElementById('tasksGrid');
const emptyState = document.getElementById('emptyState');
const messageBox = document.getElementById('message');
const refreshTasksBtn = document.getElementById('refreshTasks');
const healthChip = document.getElementById('healthStatus');
const refreshHealthBtn = document.getElementById('refreshHealth');
const editDialog = document.getElementById('editDialog');
const closeDialogBtn = document.getElementById('closeDialog');
const editForm = document.getElementById('editForm');
const editId = document.getElementById('editId');
const editTitle = document.getElementById('editTitle');
const editDescription = document.getElementById('editDescription');
const editCompleted = document.getElementById('editCompleted');

let cachedTasks = [];

const request = async (url, options = {}) => {
  const headers = options.headers ? { ...options.headers } : {};
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(url, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  let body = null;

  if (contentType.includes('application/json')) {
    body = await response.json();
  } else {
    const text = await response.text();
    body = text ? { message: text } : null;
  }

  if (!response.ok) {
    const errorMessage = body?.error || body?.message || 'Request failed';
    throw new Error(errorMessage);
  }

  return body;
};

const showMessage = (text, type = 'info') => {
  messageBox.textContent = text;
  messageBox.classList.toggle('error', type === 'error');
  messageBox.hidden = false;
};

const clearMessage = () => {
  messageBox.hidden = true;
  messageBox.textContent = '';
};

const formatDate = (value) => {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(new Date(value));
  } catch (err) {
    return value;
  }
};

const renderTasks = (tasks) => {
  tasksGrid.innerHTML = '';
  emptyState.hidden = tasks.length > 0;
  tasksGrid.setAttribute('aria-busy', 'false');

  tasks.forEach((task) => {
    const card = document.createElement('article');
    card.className = `card ${task.completed ? 'completed' : ''}`;
    card.dataset.id = task.id;

    const title = document.createElement('h3');
    title.textContent = task.title;
    card.appendChild(title);

    const desc = document.createElement('p');
    desc.textContent = task.description;
    card.appendChild(desc);

    const meta = document.createElement('p');
    meta.className = 'meta';
    meta.textContent = `Created ${formatDate(task.createdAt)}`;
    card.appendChild(meta);

    const status = document.createElement('p');
    status.className = 'meta';
    status.textContent = `Status: ${task.completed ? 'Completed' : 'In progress'}`;
    card.appendChild(status);

    const actions = document.createElement('div');
    actions.className = 'actions';

    const toggle = document.createElement('button');
    toggle.className = 'secondary';
    toggle.textContent = task.completed ? 'Mark incomplete' : 'Mark done';
    toggle.addEventListener('click', () => updateTask(task.id, { completed: !task.completed }));
    actions.appendChild(toggle);

    const editBtn = document.createElement('button');
    editBtn.className = 'secondary';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => openEditDialog(task));
    actions.appendChild(editBtn);

    const delBtn = document.createElement('button');
    delBtn.className = 'danger';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => deleteTask(task.id));
    actions.appendChild(delBtn);

    card.appendChild(actions);
    tasksGrid.appendChild(card);
  });
};

const loadTasks = async () => {
  tasksGrid.setAttribute('aria-busy', 'true');
  try {
    const data = await request('/tasks');
    cachedTasks = data;
    renderTasks(data);
  } catch (error) {
    showMessage(error.message, 'error');
    tasksGrid.setAttribute('aria-busy', 'false');
  }
};

const fetchHealth = async () => {
  healthChip.textContent = 'Checking health...';
  healthChip.classList.remove('ok', 'down');
  try {
    const data = await request('/health');
    healthChip.textContent = data.status === 'ok' ? 'API is healthy' : 'API reported an issue';
    healthChip.classList.toggle('ok', data.status === 'ok');
    healthChip.classList.toggle('down', data.status !== 'ok');
  } catch (error) {
    healthChip.textContent = 'API not reachable';
    healthChip.classList.add('down');
    showMessage(error.message, 'error');
  }
};

const createTask = async (payload) => {
  try {
    await request('/tasks', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    showMessage('Task added successfully');
    await loadTasks();
    return true;
  } catch (error) {
    showMessage(error.message, 'error');
    return false;
  }
};

const updateTask = async (id, payload) => {
  try {
    await request(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    showMessage('Task updated');
    await loadTasks();
    return true;
  } catch (error) {
    showMessage(error.message, 'error');
    return false;
  }
};

const deleteTask = async (id) => {
  if (!confirm('Delete this task?')) {
    return false;
  }

  try {
    await request(`/tasks/${id}`, { method: 'DELETE' });
    showMessage('Task deleted');
    await loadTasks();
    return true;
  } catch (error) {
    showMessage(error.message, 'error');
    return false;
  }
};

const openEditDialog = (task) => {
  editId.value = task.id;
  editTitle.value = task.title;
  editDescription.value = task.description;
  editCompleted.checked = task.completed;
  editDialog.showModal();
};

const handleAdd = async (event) => {
  event.preventDefault();
  clearMessage();
  const formData = new FormData(taskForm);
  const title = formData.get('title').trim();
  const description = formData.get('description').trim();
  if (!title || !description) {
    showMessage('Both title and description are required.', 'error');
    return;
  }

  const created = await createTask({ title, description });
  if (created) {
    taskForm.reset();
  }
};

const handleEditSubmit = async (event) => {
  event.preventDefault();
  const id = editId.value;
  const payload = {
    title: editTitle.value.trim(),
    description: editDescription.value.trim(),
    completed: editCompleted.checked
  };
  const ok = await updateTask(id, payload);
  if (ok) {
    editDialog.close();
  }
};

const wireEvents = () => {
  taskForm.addEventListener('submit', handleAdd);
  refreshTasksBtn.addEventListener('click', () => {
    clearMessage();
    loadTasks();
  });
  refreshHealthBtn.addEventListener('click', fetchHealth);
  editForm.addEventListener('submit', handleEditSubmit);
  closeDialogBtn.addEventListener('click', () => editDialog.close());
  editDialog.addEventListener('close', () => {
    editForm.reset();
  });
};

wireEvents();
fetchHealth();
loadTasks();
