/**
 * Dokunmatik kaydırma (swipe), fare sürükleme, çift dokunuş ve klavye girişlerini birleştirir.
 */
export class InputController {
  constructor(targetElement, callbacks) {
    this.el = targetElement;
    this.cb = callbacks;

    this.pointerActive = false;
    this.swipeConsumed = false;
    this.lastVerticalDir = 0;
    this.startX = 0;
    this.startY = 0;
    this.lastTapMs = 0;
    this.swipeThresholdPx = 28;

    this.bindEvents();
  }

  bindEvents() {
    this.onKeyDown = (e) => {
      if (e.repeat) {
        return;
      }

      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          this.cb.onLane?.(-1);
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          this.cb.onLane?.(1);
          break;
        case 'ArrowUp':
        case 'KeyW':
          e.preventDefault();
          this.cb.onJump?.();
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          this.cb.onSlide?.();
          break;
        case 'Space':
          e.preventDefault();
          this.cb.onCarpet?.();
          break;
        case 'KeyP':
        case 'Escape':
          this.cb.onPause?.();
          break;
      }
    };

    this.onPointerDown = (e) => {
      if (e.target.closest('button')) {
        return;
      }
      this.pointerActive = true;
      this.swipeConsumed = false;
      this.lastVerticalDir = 0;
      this.startX = e.clientX;
      this.startY = e.clientY;
    };

    this.onPointerMove = (e) => {
      if (!this.pointerActive) {
        return;
      }

      const dx = e.clientX - this.startX;
      const dy = e.clientY - this.startY;

      if (this.swipeConsumed) {
        // Parmağı kaldırmadan dikeyde tam tersi yöne çekilirse anında iptal/zıpla
        if (this.lastVerticalDir === 1 && dy <= -34) {
          this.lastVerticalDir = -1;
          this.startY = e.clientY;
          this.cb.onJump?.();
        } else if (this.lastVerticalDir === -1 && dy >= 34) {
          this.lastVerticalDir = 1;
          this.startY = e.clientY;
          this.cb.onSlide?.();
        }
        return;
      }

      if (Math.hypot(dx, dy) < this.swipeThresholdPx) {
        return;
      }

      this.swipeConsumed = true;
      this.startX = e.clientX;
      this.startY = e.clientY;
      if (Math.abs(dx) > Math.abs(dy)) {
        this.cb.onLane?.(dx > 0 ? 1 : -1);
      } else if (dy < 0) {
        this.lastVerticalDir = -1;
        this.cb.onJump?.();
      } else {
        this.lastVerticalDir = 1;
        this.cb.onSlide?.();
      }
    };

    this.onPointerUp = () => {
      if (this.pointerActive && !this.swipeConsumed) {
        const now = performance.now();
        if (now - this.lastTapMs <= 300) {
          this.lastTapMs = 0;
          this.cb.onCarpet?.();
        } else {
          this.lastTapMs = now;
        }
      }
      this.pointerActive = false;
      this.swipeConsumed = false;
      this.lastVerticalDir = 0;
    };

    window.addEventListener('keydown', this.onKeyDown);
    this.el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    this.el.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
  }
}
