import { destination } from '../src/navigation.mjs';

const $ = (selector) => document.querySelector(selector);
const dialog = $('dialog');
const bundled = location.protocol === 'chrome-extension:';
const connect = $('.connect');
const setup = $('[data-setup]');
const initial = setup.innerHTML;
let timer;

function toast(text) {
  clearTimeout(timer);
  $('.toast').textContent = text;
  $('.toast').hidden = false;
  timer = setTimeout(() => {
    $('.toast').hidden = true;
  }, 3600);
}
function display(connected) {
  document.body.classList.toggle('active', connected);
  $('.status').textContent = connected ? 'Extension connected' : 'Extension disconnected';
  connect.setAttribute('aria-pressed', String(connected));
  $('.connect span').textContent = connected ? 'Disconnect' : 'Connect extension';
  if (connected) {
    setup.innerHTML = '{{PanelsTopLeft}} Open tracker';
    setup.dataset.launch = 'tracker';
  } else {
    setup.innerHTML = initial;
    delete setup.dataset.launch;
  }
}
function setupDialog(mode) {
  const pair = mode === 'pair';
  $('#dialog-title').textContent = pair ? 'Connect JobFlow' : 'Get JobFlow for Chrome';
  $('#installation').hidden = pair;
  $('#pairing').hidden = !pair;
  $('#reason').textContent =
    mode === 'missing'
      ? 'No extension responded. If JobFlow is already installed, reload this tab or use Website in the JobFlow popup.'
      : '';
  if (!dialog.open) dialog.showModal();
}
if (bundled) {
  display(true);
  connect.hidden = true;
  $('#connection p').textContent =
    'This copy opens directly inside the JobFlow extension. The workspace buttons open separate tabs. The demo uses its own example data.';
  $('#download').remove();
  $('[data-setup]:not(.primary)').closest('details').remove();
}
$('.close').onclick = () => dialog.close();
dialog.addEventListener('click', (e) => {
  if (e.target === dialog && !dialog.matches(':hover')) dialog.close();
});
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText('chrome://extensions');
    $('#copy').textContent = 'Copied!';
    setTimeout(() => {
      $('#copy').textContent = 'chrome://extensions';
    }, 1800);
  } catch {
    $('#copy').textContent = 'Type chrome://extensions in the address bar';
  }
};
$('#privacy-link').onclick = () => {
  $('#privacy').open = true;
};
if (location.hash === '#privacy') $('#privacy').open = true;
document.addEventListener('click', (e) => {
  if (!e.isTrusted) return;
  const button = e.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-launch')) {
    const path = destination(button.dataset.launch);
    if (bundled && path) {
      chrome.tabs
        .create({ url: chrome.runtime.getURL(path) })
        .catch(() => toast('Could not open JobFlow. Try reloading the extension.'));
    } else {
      display(false);
      setupDialog('missing');
    }
  } else if (button.hasAttribute('data-setup')) {
    setupDialog('install');
  }
});
window.addEventListener('jobflow:connected', () => {
  dialog.close();
  display(true);
  toast('Connected. Choose a workspace shortcut.');
});
window.addEventListener('jobflow:disconnected', () => {
  display(false);
  toast('Disconnected from this tab.');
});
window.addEventListener('jobflow:needs-connect', () => setupDialog('pair'));
window.addEventListener('jobflow:unavailable', () => {
  display(false);
  setupDialog('missing');
});
