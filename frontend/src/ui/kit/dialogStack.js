// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/*
 * Open-dialog stack. Esc must close only the topmost dialog (a confirmation opened over a form modal closes first),
 * whatever element has focus. Each open Dialog registers itself; the window-level Esc listener asks `isTop`.
 */
export function createDialogStack() {
  const items = [];
  return {
    push(id) { if (!items.includes(id)) items.push(id); },
    remove(id) { const i = items.indexOf(id); if (i !== -1) items.splice(i, 1); },
    isTop(id) { return items.length > 0 && items[items.length - 1] === id; },
    get size() { return items.length; },
  };
}

export const dialogStack = createDialogStack();
