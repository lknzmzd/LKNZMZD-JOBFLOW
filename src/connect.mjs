import { destination, trustedPage } from './navigation.mjs';

// Observe only real clicks on the first-party launch buttons. No DOM scraping,
// external message listener, user data or remote code runs in this bridge.
if (window.top === window && trustedPage(location.href, JOBFLOW_ORIGINS)) {
  let connected = false;
  window.addEventListener(
    'click',
    async (event) => {
      if (!event.isTrusted || !trustedPage(location.href, JOBFLOW_ORIGINS)) return;
      const target = event.target.closest?.('button[data-launch]');
      const action = target?.dataset.launch;
      if (action !== 'connect' && !destination(action)) return;
      if (!document.querySelector('meta[name="jobflow-launcher"][content="1"]')) return;
      if (!chrome.runtime?.id) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const signal = (type) => window.dispatchEvent(new Event('jobflow:' + type));
      if (action === 'connect') {
        connected = !connected;
        signal(connected ? 'connected' : 'disconnected');
        return;
      }
      if (!connected) {
        signal('needs-connect');
        return;
      }
      try {
        if (await chrome.runtime.sendMessage({ type: 'jobflow.open', action })) return;
      } catch {
        /* Chrome may have reloaded the extension. */
      }
      connected = false;
      signal('unavailable');
    },
    true,
  );
}
