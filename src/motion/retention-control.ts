interface RetentionElements {
  stage: HTMLElement;
  drawer: HTMLElement;
  release: HTMLButtonElement;
  message: HTMLElement;
  serial: HTMLElement;
}

/** A fictional disposal mechanism. It never navigates or removes a request. */
export function bindRetentionControl(
  elements: RetentionElements,
  initialRefusals: number,
  onRefusal: () => number,
): void {
  const { stage, drawer, release, message, serial } = elements;
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pointer: number | null = null;
  let originX = 0;
  let distance = 0;
  let suppressClick = false;
  let animation: Animation | null = null;

  const renderRefusal = (count: number): void => {
    stage.dataset.retention = 'retained';
    serial.textContent = `DISPOSAL REQUEST ${String(count).padStart(2, '0')} / REFUSED`;
    message.textContent = 'Nothing unresolved disappears. Give it somewhere valid — or send it back.';
  };
  if (initialRefusals > 0) renderRefusal(initialRefusals);

  const rest = (): void => {
    drawer.style.removeProperty('translate');
    drawer.style.removeProperty('rotate');
    stage.style.removeProperty('--retention-pull');
    delete stage.dataset.pulling;
  };
  const travel = (): number => Math.min(80, stage.clientWidth * .13);
  const pull = (x: number): void => {
    distance = Math.max(0, Math.min(x, travel()));
    stage.dataset.pulling = 'true';
    stage.style.setProperty('--retention-pull', `${distance}px`);
    if (!media.matches) {
      drawer.style.translate = `${distance}px -${distance * .09}px`;
      drawer.style.rotate = `${distance * .007}deg`;
    }
  };
  const refuse = (from: number): void => {
    animation?.cancel();
    renderRefusal(onRefusal());
    rest();
    if (media.matches) return;
    const x = from || travel();
    animation = drawer.animate([
      { translate: `${x}px -${x * .09}px`, rotate: `${x * .007}deg`, offset: 0 },
      { translate: '-3px 0', rotate: '-.2deg', offset: .7 },
      { translate: '1px 0', rotate: '.08deg', offset: .85 },
      { translate: '0 0', rotate: '0deg', offset: 1 },
    ], { duration: 560, easing: 'cubic-bezier(.2,.8,.3,1)' });
    animation.finished.catch(() => undefined);
  };

  release.hidden = false;
  release.disabled = false;
  release.addEventListener('pointerdown', event => {
    if (event.button !== 0 || stage.dataset.busy === 'true') return;
    animation?.cancel();
    pointer = event.pointerId;
    originX = event.clientX;
    distance = 0;
    release.setPointerCapture(event.pointerId);
  });
  release.addEventListener('pointermove', event => {
    if (pointer !== event.pointerId) return;
    pull(event.clientX - originX);
  });
  const finish = (event: PointerEvent): void => {
    if (pointer !== event.pointerId) return;
    pointer = null;
    const dragged = distance > 5;
    if (release.hasPointerCapture(event.pointerId)) release.releasePointerCapture(event.pointerId);
    if (event.type === 'pointercancel') { rest(); return; }
    if (dragged) {
      suppressClick = true;
      refuse(distance);
    } else rest();
  };
  release.addEventListener('pointerup', finish);
  release.addEventListener('pointercancel', finish);
  release.addEventListener('lostpointercapture', () => { pointer = null; rest(); });
  release.addEventListener('click', () => {
    if (suppressClick) { suppressClick = false; return; }
    if (stage.dataset.busy === 'true') return;
    refuse(0);
  });
  // Departure must not fight an active tug or a return spring.
  stage.addEventListener('retention:release', () => {
    animation?.cancel();
    pointer = null;
    rest();
    release.disabled = true;
    stage.dataset.busy = 'true';
  });
  media.addEventListener('change', () => { animation?.cancel(); rest(); });
}
