const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Simple in-memory store for demo purposes
let tasks = [];
let nextId = 1;

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/tasks', (req, res) => {
  res.json(tasks);
});

app.post('/tasks', (req, res) => {
  const { title, description } = req.body || {};

  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'Title is required and must be a non-empty string.' });
  }

  if (typeof description !== 'string' || !description.trim()) {
    return res.status(400).json({ error: 'Description is required and must be a non-empty string.' });
  }

  const task = {
    id: nextId++,
    title: title.trim(),
    description: description.trim(),
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.push(task);
  res.status(201).json(task);
});

app.put('/tasks/:id', (req, res) => {
  const taskId = Number.parseInt(req.params.id, 10);

  if (Number.isNaN(taskId)) {
    return res.status(400).json({ error: 'Task id must be a number.' });
  }

  const task = tasks.find((item) => item.id === taskId);

  if (!task) {
    return res.status(404).json({ error: `Task with id ${taskId} was not found.` });
  }

  const { title, description, completed } = req.body || {};

  if (title === undefined && description === undefined && completed === undefined) {
    return res.status(400).json({ error: 'Provide at least one field to update: title, description, completed.' });
  }

  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Title must be a non-empty string.' });
    }
    task.title = title.trim();
  }

  if (description !== undefined) {
    if (typeof description !== 'string' || !description.trim()) {
      return res.status(400).json({ error: 'Description must be a non-empty string.' });
    }
    task.description = description.trim();
  }

  if (completed !== undefined) {
    if (typeof completed !== 'boolean') {
      return res.status(400).json({ error: 'Completed must be a boolean.' });
    }
    task.completed = completed;
  }

  res.json(task);
});

app.delete('/tasks/:id', (req, res) => {
  const taskId = Number.parseInt(req.params.id, 10);

  if (Number.isNaN(taskId)) {
    return res.status(400).json({ error: 'Task id must be a number.' });
  }

  const index = tasks.findIndex((item) => item.id === taskId);

  if (index === -1) {
    return res.status(404).json({ error: `Task with id ${taskId} was not found.` });
  }

  tasks.splice(index, 1);
  res.status(204).send();
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON payload.' });
  }

  console.error(err);
  res.status(500).json({ error: 'Unexpected error occurred.' });
});

app.listen(PORT, () => {
  console.log(`Task API listening on port ${PORT}`);
});
