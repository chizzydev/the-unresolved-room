import type { DestinationValue } from './motion-system';

/** Bind essential input before loading the optional animation engine. */
export function bindRoutingControl(
  carriage: HTMLElement,
  track: HTMLElement,
  commit: (destination: DestinationValue) => void,
): (destination: DestinationValue) => void {
  let pointer: number | null = null;
  let startClientX = 0;
  let startX = 0;
  let currentX = 0;
  const maximum = (): number => Math.max(0, track.clientWidth - carriage.offsetWidth - 4);

  carriage.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointer = event.pointerId;
    startClientX = event.clientX;
    const transform = getComputedStyle(carriage).transform;
    startX = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m41;
    currentX = startX;
    // Cancel an optional destination spring before taking direct control.
    carriage.dispatchEvent(new Event('routing:grab'));
    carriage.setPointerCapture(event.pointerId);
    carriage.dataset.dragging = 'true';
    carriage.dataset.grabbed = 'true';
  });
  carriage.addEventListener('pointermove', event => {
    if (pointer !== event.pointerId) return;
    const max = maximum();
    const raw = startX + event.clientX - startClientX;
    currentX = Math.max(0, Math.min(raw, max));
    carriage.style.transform = `translate3d(${currentX}px, 0, 0)`;
  });
  const settle = (event: PointerEvent): void => {
    if (pointer !== event.pointerId) return;
    pointer = null;
    delete carriage.dataset.dragging;
    delete carriage.dataset.grabbed;
    if (carriage.hasPointerCapture(event.pointerId)) carriage.releasePointerCapture(event.pointerId);
    const destination = currentX >= maximum() * .5 ? 'home' : 'current';
    carriage.style.transform = `translate3d(${destination === 'home' ? maximum() : 0}px, 0, 0)`;
    commit(destination);
  };
  carriage.addEventListener('pointerup', settle);
  carriage.addEventListener('pointercancel', settle);
  return destination => {
    if (pointer !== null) return;
    carriage.style.transform = `translate3d(${destination === 'home' ? maximum() : 0}px, 0, 0)`;
  };
}
