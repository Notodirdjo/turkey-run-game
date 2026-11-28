// Tom's Great Escape — keyboard, mouse and touch input.
// One action layer: jump (and double jump), slide, start, restart, pause,
// mute. Clicking or tapping anywhere jumps, so mouse-only players can
// play the whole game; keyboard players get the full set.

export class Input {
  constructor(canvas) {
    this.jumpPressed = false; // edge: consumed by the game loop each frame
    this.jumpHeld = false;
    this.slidePressed = false;
    this.slideHeld = false;
    this.startPressed = false;
    this.restartPressed = false;
    this.pausePressed = false;
    this.mutePressed = false;
    this.pointerX = 0;
    this.pointerY = 0;

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      switch (event.code) {
        case 'Space':
        case 'ArrowUp':
        case 'KeyW':
          this.jumpPressed = true;
          this.jumpHeld = true;
          event.preventDefault();
          break;
        case 'ArrowDown':
        case 'KeyS':
          this.slidePressed = true;
          this.slideHeld = true;
          event.preventDefault();
          break;
        case 'Enter':
          this.startPressed = true;
          break;
        case 'KeyR':
          this.restartPressed = true;
          break;
        case 'KeyP':
        case 'Escape':
          this.pausePressed = true;
          break;
        case 'KeyM':
          this.mutePressed = true;
          break;
        default:
          break;
      }
    });

    window.addEventListener('keyup', (event) => {
      if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') this.jumpHeld = false;
      if (event.code === 'ArrowDown' || event.code === 'KeyS') this.slideHeld = false;
    });

    // A click or tap is a jump in play, and a start/restart tap on the
    // title and end screens. Buttons on those screens are hit-tested by
    // the game using pointerX/pointerY, so the canvas reports the point.
    const press = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointerX = event.clientX - rect.left;
      this.pointerY = event.clientY - rect.top;
      this.jumpPressed = true;
      this.jumpHeld = true;
      this.startPressed = true;
    };
    canvas.addEventListener('pointerdown', press);
    window.addEventListener('pointerup', () => {
      this.jumpHeld = false;
    });
  }

  // Edges are one-frame signals: the loop reads them, then clears them.
  consumeEdges() {
    const edges = {
      jump: this.jumpPressed,
      slide: this.slidePressed,
      start: this.startPressed,
      restart: this.restartPressed,
      pause: this.pausePressed,
      mute: this.mutePressed,
    };
    this.jumpPressed = false;
    this.slidePressed = false;
    this.startPressed = false;
    this.restartPressed = false;
    this.pausePressed = false;
    this.mutePressed = false;
    return edges;
  }
}
