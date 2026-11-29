const failedRequest = document.querySelector<HTMLElement>('#failed-request');
const backButton = document.querySelector<HTMLButtonElement>('#back-button');

if (failedRequest) {
  // textContent keeps arbitrary URL input inert. The fragment is shown because
  // this is a browser-visible address display; later domain logic will separate
  // server request-target semantics from browser-local fragment state.
  failedRequest.textContent = window.location.href;
}

backButton?.addEventListener('click', () => {
  if (window.history.length > 1) {
    window.history.back();
    return;
  }

  window.location.assign('/');
});
