// Ember Clash — keyboard input.
// Tracks which keys are held and which were just pressed this frame, so a
// tap of punch or jump fires exactly once even if the key is held down.
// Both players share one keyboard; each has their own key map.

export class Keyboard {
  constructor() {
    this.held = new Set();
    this.justPressed = new Set();
    this.anyKeyAt = 0;
  }

  attach(target = globalThis) {
    target.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.held.add(event.code);
      this.justPressed.add(event.code);
      this.anyKeyAt = performance.now();
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    });
    target.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    target.addEventListener('blur', () => {
      this.held.clear();
    });
  }

  isDown(code) {
    return this.held.has(code);
  }

  // True once, on the frame the key went down. The game clears the set
  // after every logic step so a press is never read twice.
  wasPressed(code) {
    return this.justPressed.has(code);
  }

  endFrame() {
    this.justPressed.clear();
  }

  // Test hook: pretend a key was pressed, used by the automated playtest.
  press(code) {
    this.held.add(code);
    this.justPressed.add(code);
  }

  release(code) {
    this.held.delete(code);
  }
}

// Reads one fighter's mapped keys out of the shared keyboard.
export class FighterInput {
  constructor(keyboard, mapping) {
    this.keyboard = keyboard;
    this.map = mapping;
  }

  moveDirection() {
    const k = this.keyboard;
    const left = k.isDown(this.map.left) ? -1 : 0;
    const right = k.isDown(this.map.right) ? 1 : 0;
    return left + right;
  }

  get blocking() {
    return this.keyboard.isDown(this.map.block);
  }

  get jumpPressed() {
    return this.keyboard.wasPressed(this.map.jump);
  }

  get punchPressed() {
    return this.keyboard.wasPressed(this.map.punch);
  }

  get kickPressed() {
    return this.keyboard.wasPressed(this.map.kick);
  }

  get specialPressed() {
    return this.keyboard.wasPressed(this.map.special);
  }
}
