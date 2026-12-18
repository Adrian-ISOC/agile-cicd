'use strict';

/**
 * Almacén de tareas en memoria. Se crea por instancia de la app para que
 * cada prueba trabaje con datos aislados.
 */
function createTaskStore() {
  const tasks = new Map();
  let nextId = 1;

  function validateTitle(title) {
    if (typeof title !== 'string' || title.trim().length === 0) {
      return 'El campo "title" es obligatorio y debe ser un texto no vacío';
    }
    if (title.trim().length > 100) {
      return 'El campo "title" no puede superar 100 caracteres';
    }
    return null;
  }

  return {
    list() {
      return Array.from(tasks.values());
    },

    get(id) {
      return tasks.get(id) || null;
    },

    create(title) {
      const error = validateTitle(title);
      if (error) {
        return { error };
      }
      const task = {
        id: nextId++,
        title: title.trim(),
        done: false,
        createdAt: new Date().toISOString(),
      };
      tasks.set(task.id, task);
      return { task };
    },

    update(id, changes) {
      const task = tasks.get(id);
      if (!task) {
        return { notFound: true };
      }
      if (changes.title !== undefined) {
        const error = validateTitle(changes.title);
        if (error) {
          return { error };
        }
        task.title = changes.title.trim();
      }
      if (changes.done !== undefined) {
        if (typeof changes.done !== 'boolean') {
          return { error: 'El campo "done" debe ser booleano' };
        }
        task.done = changes.done;
      }
      return { task };
    },

    remove(id) {
      return tasks.delete(id);
    },
  };
}

module.exports = { createTaskStore };
