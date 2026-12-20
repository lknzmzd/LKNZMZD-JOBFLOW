export const destinations = ['tracker', 'new', 'cv', 'archive', 'settings'];
export function destination(value) {
  return destinations.includes(value) ? 'index.html#' + value : null;
}
export function trustedPage(url, origins) {
  try {
    const page = new URL(url);
    return (
      page.protocol === 'https:' &&
      origins.includes(page.origin) &&
      ['/', '/index', '/index.html'].includes(page.pathname)
    );
  } catch {
    return false;
  }
}
export function allowedRequest(message, sender, id, origins) {
  if (
    sender.id !== id ||
    sender.frameId !== 0 ||
    !sender.tab ||
    !trustedPage(sender.url, origins) ||
    sender.origin !== new URL(sender.url).origin ||
    message?.type !== 'jobflow.open' ||
    Object.keys(message).length !== 2
  )
    return null;
  return destination(message.action);
}
