'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

describe('GET /health', () => {
  it('responde 200 con estado ok', async () => {
    const res = await request(createApp()).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.version).toBeDefined();
  });
});

describe('GET /api/sum', () => {
  const app = createApp();

  it('suma dos números', async () => {
    const res = await request(app).get('/api/sum?a=2&b=3.5');
    expect(res.status).toBe(200);
    expect(res.body.result).toBe(5.5);
  });

  it('rechaza parámetros no numéricos', async () => {
    const res = await request(app).get('/api/sum?a=dos&b=3');
    expect(res.status).toBe(400);
  });

  it('rechaza parámetros ausentes', async () => {
    const res = await request(app).get('/api/sum?a=1');
    expect(res.status).toBe(400);
  });
});

describe('CRUD /api/tasks', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  it('empieza con la lista vacía', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('crea una tarea y la lista', async () => {
    const created = await request(app).post('/api/tasks').send({ title: '  Configurar Jenkins  ' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ id: 1, title: 'Configurar Jenkins', done: false });

    const list = await request(app).get('/api/tasks');
    expect(list.body).toHaveLength(1);
  });

  it('valida el título al crear', async () => {
    expect((await request(app).post('/api/tasks').send({})).status).toBe(400);
    expect((await request(app).post('/api/tasks').send({ title: '   ' })).status).toBe(400);
    expect((await request(app).post('/api/tasks').send({ title: 'x'.repeat(101) })).status).toBe(400);
  });

  it('obtiene una tarea por id', async () => {
    await request(app).post('/api/tasks').send({ title: 'Escribir pruebas' });
    const res = await request(app).get('/api/tasks/1');
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Escribir pruebas');
  });

  it('devuelve 404 para ids inexistentes o inválidos', async () => {
    expect((await request(app).get('/api/tasks/99')).status).toBe(404);
    expect((await request(app).get('/api/tasks/abc')).status).toBe(404);
    expect((await request(app).patch('/api/tasks/abc').send({ done: true })).status).toBe(404);
    expect((await request(app).patch('/api/tasks/99').send({ done: true })).status).toBe(404);
    expect((await request(app).delete('/api/tasks/99')).status).toBe(404);
  });

  it('actualiza título y estado', async () => {
    await request(app).post('/api/tasks').send({ title: 'Build Docker' });
    const res = await request(app).patch('/api/tasks/1').send({ title: 'Build imagen Docker', done: true });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: 'Build imagen Docker', done: true });
  });

  it('valida los campos al actualizar', async () => {
    await request(app).post('/api/tasks').send({ title: 'Trivy' });
    expect((await request(app).patch('/api/tasks/1').send({ done: 'si' })).status).toBe(400);
    expect((await request(app).patch('/api/tasks/1').send({ title: '' })).status).toBe(400);
  });

  it('elimina una tarea', async () => {
    await request(app).post('/api/tasks').send({ title: 'Borrar' });
    expect((await request(app).delete('/api/tasks/1')).status).toBe(204);
    expect((await request(app).get('/api/tasks/1')).status).toBe(404);
  });
});

describe('Manejo de errores', () => {
  it('devuelve 404 en rutas desconocidas', async () => {
    const res = await request(createApp()).get('/no-existe');
    expect(res.status).toBe(404);
  });

  it('devuelve 400 con JSON inválido', async () => {
    const res = await request(createApp())
      .post('/api/tasks')
      .set('Content-Type', 'application/json')
      .send('{"title": ');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('JSON inválido');
  });
});
