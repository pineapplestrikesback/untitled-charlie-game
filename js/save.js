// Little localStorage keeper. Charlie's week, remembered between visits.
// Never throws — a busted or absent save just means "new game".
const Save = (() => {
  const KEY = "charlie-save-v1";

  function write(g) {
    try {
      const payload = {
        v: 1,
        chapter: g.chapter,
        finished: !!g.finished, // she did the whole week
        tasks: {},
        bones: Array.from(g.bones || []),
        charlie: { x: Math.round(g.charlie.x), y: Math.round(g.charlie.y) },
        flags: {
          gateOpen: !!World.gateOpen,
          vetDoorOpen: !!World.vetDoorOpen,
          parkGateOpen: !!World.parkGateOpen,
          marketGateOpen: !!World.marketGateOpen,
          partyMode: !!World.partyMode,
        },
      };
      for (const id in g.tasks) payload.tasks[id] = !!g.tasks[id].done;
      localStorage.setItem(KEY, JSON.stringify(payload));
    } catch (e) {
      // a full or blocked storage is not a reason to ruin the walk
    }
  }

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || d.v !== 1 || typeof d.chapter !== "number") return null;
      return d;
    } catch (e) {
      return null;
    }
  }

  function has() { return !!read(); }

  function clear() {
    try { localStorage.removeItem(KEY); } catch (e) {}
  }

  return { write, read, has, clear };
})();
