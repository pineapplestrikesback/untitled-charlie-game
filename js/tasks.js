// The to-do lists live in the chapter defs now (see js/chapters.js, which
// builds the global TASK_DEFS from them). This file just keeps the small
// task bookkeeping the rest of the game calls by name.

function initTasks(g) {
  g.tasks = {};
  for (const id in TASK_DEFS)
    for (const [tid] of TASK_DEFS[id].tasks)
      g.tasks[tid] = { done: false, act: +id };
}

function chapterComplete(g, id) {
  const d = TASK_DEFS[id];
  return !!d && d.tasks.every(([tid]) => g.tasks[tid] && g.tasks[tid].done);
}

// kept for any legacy caller — Days 1..3 used to be "acts"
const actComplete = chapterComplete;
