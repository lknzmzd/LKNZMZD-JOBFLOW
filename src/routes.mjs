import { allowedRequest } from './navigation.mjs';

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  const path = allowedRequest(message, sender, chrome.runtime.id, JOBFLOW_ORIGINS);
  if (!path) return false;
  chrome.tabs.create({ url: chrome.runtime.getURL(path) }).then(
    () => respond(true),
    () => respond(false),
  );
  return true;
});
