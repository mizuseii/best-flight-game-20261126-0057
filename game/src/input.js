// SKYFERRY input: keyboard state plus mouse clicks on canvas buttons.
// Keys are read as a held set each frame; clicks are queued as events.

export function createInput(canvas) {
  const held = new Set();
  const clicks = [];
  let anyKey = false;

  const KEYMAP = {
    ArrowUp: 'throttleUp', KeyW: 'throttleUp',
    ArrowDown: 'throttleDown', KeyS: 'throttleDown',
    ArrowLeft: 'pitchUp', KeyA: 'pitchUp',
    ArrowRight: 'pitchDown', KeyD: 'pitchDown',
    Space: 'brake',
    KeyG: 'gear',
    KeyP: 'pause',
    KeyM: 'mute',
    Enter: 'confirm',
    Digit1: 'contract1', Digit2: 'contract2', Digit3: 'contract3',
    Digit4: 'contract4', Digit5: 'contract5', Digit6: 'contract6',
  };

  function onKeyDown(e) {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!e.repeat) {
      held.add(KEYMAP[e.code] || e.code);
      anyKey = true;
      if (e.code === 'KeyG') clicks.push({ type: 'gear' });
      if (e.code === 'KeyP') clicks.push({ type: 'pause' });
      if (e.code === 'KeyM') clicks.push({ type: 'mute' });
      if (e.code === 'Enter' || e.code === 'Space') clicks.push({ type: 'confirm' });
      if (e.code.startsWith('Digit')) clicks.push({ type: 'contract', n: Number(e.code.slice(5)) });
    }
  }

  function onKeyUp(e) {
    held.delete(KEYMAP[e.code] || e.code);
  }

  function onPointer(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    clicks.push({ type: 'click', x, y });
    anyKey = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  return {
    is(action) { return held.has(action); },
    takeClicks() { return clicks.splice(0, clicks.length); },
    get anyKey() { return anyKey; },
    clearAnyKey() { anyKey = false; },
  };
}
