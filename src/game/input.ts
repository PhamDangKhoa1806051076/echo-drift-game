export class InputHandler {
  private keys = new Set<string>();
  public mouseX = 0;
  public mouseY = 0;
  public mouseActive = false;
  public mouseDown = false;
  private pendingAttack = false;

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onMouseMoveBound: (e: MouseEvent) => void;
  private onMouseDownBound: (e: MouseEvent) => void;
  private onMouseUpBound: (e: MouseEvent) => void;
  private onContextMenuBound: (e: MouseEvent) => void;
  private onClickBound: (e: MouseEvent) => void;
  private onBlurBound: () => void;

  private onDashPressed?: () => void;
  private onSkillPressed?: () => void;
  private onOverdrivePressed?: () => void;
  private onRerollPressed?: () => void;
  private onPausePressed?: () => void;
  private onConfirmPressed?: () => void;
  private onSelectUpgrade?: (index: number) => void;

  constructor(
    private element: HTMLElement,
    handlers: {
      onDashPressed?: () => void;
      onSkillPressed?: () => void;
      onOverdrivePressed?: () => void;
      onRerollPressed?: () => void;
      onPausePressed?: () => void;
      onConfirmPressed?: () => void;
      onSelectUpgrade?: (index: number) => void;
    }
  ) {
    this.onDashPressed = handlers.onDashPressed;
    this.onSkillPressed = handlers.onSkillPressed;
    this.onOverdrivePressed = handlers.onOverdrivePressed;
    this.onRerollPressed = handlers.onRerollPressed;
    this.onPausePressed = handlers.onPausePressed;
    this.onConfirmPressed = handlers.onConfirmPressed;
    this.onSelectUpgrade = handlers.onSelectUpgrade;

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onMouseMoveBound = this.handleMouseMove.bind(this);
    this.onMouseDownBound = this.handleMouseDown.bind(this);
    this.onMouseUpBound = this.handleMouseUp.bind(this);
    this.onContextMenuBound = this.handleContextMenu.bind(this);
    this.onClickBound = this.handleClick.bind(this);
    this.onBlurBound = this.handleBlur.bind(this);

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    this.element.addEventListener('mousemove', this.onMouseMoveBound);
    this.element.addEventListener('mousedown', this.onMouseDownBound);
    window.addEventListener('mouseup', this.onMouseUpBound);
    this.element.addEventListener('contextmenu', this.onContextMenuBound);
    this.element.addEventListener('click', this.onClickBound);
    window.addEventListener('blur', this.onBlurBound);
  }

  private updatePointer(e: MouseEvent): void {
    const rect = this.element.getBoundingClientRect();
    this.mouseX = e.clientX - rect.left;
    this.mouseY = e.clientY - rect.top;
    this.mouseActive = true;
  }

  private isUiTarget(target: EventTarget | null): boolean {
    return (
      target instanceof HTMLElement &&
      target.closest('button, input, select, textarea, a, label') !== null
    );
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    // A focused settings slider needs the arrow keys for itself
    if (
      !(e.target instanceof HTMLInputElement) &&
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)
    ) {
      e.preventDefault();
    }

    const wasDown = this.keys.has(code);
    this.keys.add(code);

    if (!wasDown) {
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
        this.onDashPressed?.();
      } else if (code === 'KeyF') {
        this.onSkillPressed?.();
      } else if (code === 'KeyE' || code === 'KeyQ') {
        this.onOverdrivePressed?.();
      } else if (code === 'KeyR') {
        this.onRerollPressed?.();
      } else if (code === 'KeyP' || code === 'Escape') {
        this.onPausePressed?.();
      } else if (code === 'Enter') {
        // A button reached with Tab takes Enter for itself
        if (!(e.target instanceof HTMLButtonElement)) this.onConfirmPressed?.();
      } else if (code === 'Digit1') {
        this.onSelectUpgrade?.(0);
      } else if (code === 'Digit2') {
        this.onSelectUpgrade?.(1);
      } else if (code === 'Digit3') {
        this.onSelectUpgrade?.(2);
      }
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleMouseMove(e: MouseEvent): void {
    this.updatePointer(e);
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.isUiTarget(e.target)) return;
    this.updatePointer(e);
    if (e.button === 0) {
      this.mouseDown = true;
      this.pendingAttack = true;
    } else if (e.button === 2) {
      this.onSkillPressed?.();
    }
  }

  private handleMouseUp(e: MouseEvent): void {
    if (e.button === 0) {
      this.mouseDown = false;
    }
  }

  private handleContextMenu(e: MouseEvent): void {
    if (!this.isUiTarget(e.target)) {
      e.preventDefault();
    }
  }

  /** A button pressed with the mouse hands Enter back to the game. */
  private handleClick(e: MouseEvent): void {
    const focused = document.activeElement;
    if (e.detail > 0 && focused instanceof HTMLButtonElement) focused.blur();
  }

  private handleBlur(): void {
    this.keys.clear();
    this.clearMouseState();
  }

  public consumePendingAttack(): boolean {
    if (!this.pendingAttack) return false;
    this.pendingAttack = false;
    return true;
  }

  public clearMouseState(): void {
    this.mouseDown = false;
    this.pendingAttack = false;
  }

  public getMoveVector(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;

    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  public destroy(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.element.removeEventListener('mousemove', this.onMouseMoveBound);
    this.element.removeEventListener('mousedown', this.onMouseDownBound);
    window.removeEventListener('mouseup', this.onMouseUpBound);
    this.element.removeEventListener('contextmenu', this.onContextMenuBound);
    this.element.removeEventListener('click', this.onClickBound);
    window.removeEventListener('blur', this.onBlurBound);
  }
}
