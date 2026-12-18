'use strict';

const express = require('express');
const { createTaskStore } = require('./taskStore');
const pkg = require('../package.json');

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function createApp() {
  const app = express();
  const store = createTaskStore();

  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      version: process.env.APP_VERSION || pkg.version,
      uptime: Math.round(process.uptime()),
    });
  });

  app.get('/api/sum', (req, res) => {
    const a = Number(req.query.a);
    const b = Number(req.query.b);
    if (req.query.a === undefined || req.query.b === undefined || Number.isNaN(a) || Number.isNaN(b)) {
      return res.status(400).json({ error: 'Los parámetros "a" y "b" deben ser números' });
    }
    return res.json({ a, b, result: a + b });
  });

  app.get('/api/tasks', (req, res) => {
    res.json(store.list());
  });

  app.post('/api/tasks', (req, res) => {
    const { task, error } = store.create(req.body && req.body.title);
    if (error) {
      return res.status(400).json({ error });
    }
    return res.status(201).json(task);
  });

  app.get('/api/tasks/:id', (req, res) => {
    const id = parseId(req.params.id);
    const task = id && store.get(id);
    if (!task) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }
    return res.json(task);
  });

  app.patch('/api/tasks/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }
    const { task, error, notFound } = store.update(id, req.body || {});
    if (notFound) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }
    if (error) {
      return res.status(400).json({ error });
    }
    return res.json(task);
  });

  app.delete('/api/tasks/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id || !store.remove(id)) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }
    return res.status(204).end();
  });

  app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'JSON inválido' });
    }
    return res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}

module.exports = { createApp };
