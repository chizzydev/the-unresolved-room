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
): MotionController {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';

  let carriageAnimation: ReturnType<typeof animate> | null = null;
  const maxCarriageX = (): number => {
    const { destinationCarriage, detentTrack } = elements;
    if (!destinationCarriage || !detentTrack) return 0;
    return Math.max(0, detentTrack.clientWidth - destinationCarriage.offsetWidth - 4);
  };

  const setCarriageDirect = (x: number): void => {
    const { destinationCarriage } = elements;
    if (!destinationCarriage) return;
    destinationCarriage.style.transform = `translate3d(${x}px, 0, 0)`;
  };

  const snapCarriage = (destination: DestinationValue, immediate = false): void => {
    const { destinationCarriage } = elements;
    if (!destinationCarriage) return;
    if (destinationCarriage.dataset.dragging === 'true') return;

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

  const syncDestination = (destination: DestinationValue, immediate = false): void => {
    snapCarriage(destination, immediate);
  };

  const playEntry = (returned: boolean): void => {
    document.documentElement.removeAttribute('data-return-pending');
    if (reduced || !returned) return;
    // The request is seated before it becomes operable. Stamp its return without
    // moving the controls under a pointer or hiding the registered identity.
    if (elements.stateLabel) animate(elements.stateLabel, {
      scale: [1.12, 1], rotate: [-2, 0], duration: 220, ease: 'out(3)',
    });
    if (elements.attemptCount) animate(elements.attemptCount, {
      scale: [1.1, 1], duration: 220, ease: 'out(3)',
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

  elements.destinationCarriage?.addEventListener('routing:grab', () => carriageAnimation?.pause());

  return {
    syncDestination,
    playEntry,
    depart,
  };
}
