// The offline build always has a usable Website button, even before DNS setup.
export function openWebsite() {
  const url = JOBFLOW_SITE ? JOBFLOW_SITE + '/' : chrome.runtime.getURL('site/index.html');
  return chrome.tabs.create({ url });
}
