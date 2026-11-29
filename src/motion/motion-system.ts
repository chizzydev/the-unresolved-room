import { animate, createTimeline, spring } from 'animejs';

export type DestinationValue = 'current' | 'home';
export type DepartureKind = 'replay' | 'home';

export interface MotionController {
  syncDestination(destination: DestinationValue, immediate?: boolean): void;
  playEntry(returned: boolean): void;
  depart(kind: DepartureKind): Promise<void>;
}

interface MotionElements {
  requestObject: HTMLElement | null;
  memoryShadow: HTMLElement | null;
  destinationCarriage: HTMLElement | null;
  detentTrack: HTMLElement | null;
  sendButton: HTMLButtonElement | null;
  stateLabel: HTMLElement | null;
  attemptCount: HTMLElement | null;
}

export function createMotionSystem(
  elements: MotionElements,
  commitDestination: (destination: DestinationValue) => void,
): MotionController {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';

  let carriageAnimation: ReturnType<typeof animate> | null = null;
  let dragPointerId: number | null = null;
  let dragStartClientX = 0;
  let dragStartX = 0;

  const maxCarriageX = (): number => {
    const { destinationCarriage, detentTrack } = elements;
    if (!destinationCarriage || !detentTrack) return 0;
    return Math.max(0, detentTrack.clientWidth - destinationCarriage.offsetWidth - 4);
  };

  const currentCarriageX = (): number => {
    const { destinationCarriage } = elements;
    if (!destinationCarriage) return 0;
    const transform = getComputedStyle(destinationCarriage).transform;
    if (!transform || transform === 'none') return 0;
    try {
      return new DOMMatrixReadOnly(transform).m41;
    } catch {
      return 0;
    }
  };

  const setCarriageDirect = (x: number): void => {
    const { destinationCarriage } = elements;
    if (!destinationCarriage) return;
    destinationCarriage.style.transform = `translate3d(${x}px, 0, 0)`;
  };

  const snapCarriage = (destination: DestinationValue, immediate = false): void => {
    const { destinationCarriage } = elements;
    if (!destinationCarriage) return;

    const target = destination === 'home' ? maxCarriageX() : 0;
    carriageAnimation?.pause();

    if (reduced || immediate) {
      setCarriageDirect(target);
      return;
    }

    carriageAnimation = animate(destinationCarriage, {
      x: target,
      ease: spring({ stiffness: 255, damping: 25, mass: 0.68 }),
    });
  };

  const bindCarriage = (): void => {
    const { destinationCarriage } = elements;
    if (!destinationCarriage || reduced) return;

    destinationCarriage.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      carriageAnimation?.pause();
      dragPointerId = event.pointerId;
      dragStartClientX = event.clientX;
      dragStartX = currentCarriageX();
      destinationCarriage.setPointerCapture(event.pointerId);
      destinationCarriage.dataset.dragging = 'true';
      destinationCarriage.dataset.grabbed = 'true';
    });

    destinationCarriage.addEventListener('pointermove', (event) => {
      if (dragPointerId !== event.pointerId) return;

      const max = maxCarriageX();
      let next = dragStartX + (event.clientX - dragStartClientX);

      if (next < 0) next *= 0.22;
      if (next > max) next = max + (next - max) * 0.22;

      setCarriageDirect(next);
    });

    const settle = (event: PointerEvent): void => {
      if (dragPointerId !== event.pointerId) return;

      const max = maxCarriageX();
      const x = currentCarriageX();
      const destination: DestinationValue = x >= max * 0.5 ? 'home' : 'current';

      dragPointerId = null;
      delete destinationCarriage.dataset.dragging;

      try {
        destinationCarriage.releasePointerCapture(event.pointerId);
      } catch {
        // Capture can already be released by the browser on cancellation.
      }

      commitDestination(destination);
      snapCarriage(destination);

      window.setTimeout(() => {
        delete destinationCarriage.dataset.grabbed;
      }, 120);
    };

    destinationCarriage.addEventListener('pointerup', settle);
    destinationCarriage.addEventListener('pointercancel', settle);
  };

  const syncDestination = (destination: DestinationValue, immediate = false): void => {
    snapCarriage(destination, immediate);
  };

  const playEntry = (returned: boolean): void => {
    const { requestObject, memoryShadow, stateLabel, attemptCount } = elements;
    if (!requestObject) {
      document.documentElement.removeAttribute('data-return-pending');
      return;
    }

    if (reduced) {
      document.documentElement.removeAttribute('data-return-pending');
      return;
    }

    if (returned) {
      if (stateLabel) stateLabel.style.opacity = '0';
      if (attemptCount) attemptCount.style.opacity = '0';

      document.documentElement.removeAttribute('data-return-pending');

      const timeline = createTimeline({
        defaults: { ease: 'out(3)' },
      });

      if (memoryShadow) {
        timeline.add(memoryShadow, {
          opacity: [1, 0.56],
          duration: 500,
        }, 0);
      }

      timeline.add(requestObject, {
        x: [158, 0],
        y: [-6, 0],
        rotate: [0.55, 0],
        scale: [0.982, 1],
        opacity: [0.05, 1],
        ease: spring({ stiffness: 215, damping: 23, mass: 0.9 }),
      }, 0);

      // Final 2–3 px mechanical seating: contact, compression, release.
      timeline.add(requestObject, {
        x: -3,
        scaleX: 0.996,
        scaleY: 1.004,
        duration: 62,
        ease: 'in(2)',
      }, 405);

      timeline.add(requestObject, {
        x: 0,
        scaleX: 1,
        scaleY: 1,
        duration: 86,
        ease: 'out(3)',
      }, 467);

      if (stateLabel) {
        timeline.add(stateLabel, {
          y: [4, 0],
          opacity: [0, 1],
          duration: 150,
        }, 515);
      }

      if (attemptCount) {
        timeline.add(attemptCount, {
          y: [4, 0],
          scale: [0.88, 1],
          opacity: [0, 1],
          ease: spring({ stiffness: 285, damping: 25, mass: 0.56 }),
        }, 540);
      }

      return;
    }

    document.documentElement.removeAttribute('data-return-pending');
    animate(requestObject, {
      y: [-22, 0],
      scale: [0.994, 1],
      opacity: [0.35, 1],
      ease: spring({ stiffness: 205, damping: 24, mass: 0.85 }),
    });
  };

  const depart = async (kind: DepartureKind): Promise<void> => {
    const { requestObject, memoryShadow, sendButton } = elements;
    if (!requestObject || reduced) return;

    if (sendButton) sendButton.disabled = true;

    const timeline = createTimeline({
      defaults: { ease: 'in(3)' },
    });

    if (memoryShadow) {
      timeline.add(memoryShadow, {
        opacity: [0.56, 1],
        duration: 150,
      }, 0);
    }

    timeline.add(requestObject, {
      x: [0, kind === 'home' ? 180 : 150],
      y: [0, -6],
      rotate: [0, 0.48],
      scale: [1, 0.984],
      opacity: [1, 0.08],
      duration: kind === 'home' ? 280 : 255,
    }, 0);

    await timeline.then(() => undefined);
  };

  bindCarriage();

  return {
    syncDestination,
    playEntry,
    depart,
  };
}
