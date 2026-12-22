/**
 * The header's Post menu opens a page with `?new=1` so that page's "add" form
 * starts open. Once the form has done its job, drop the flag from the address
 * bar so a refresh or a shared link doesn't open it again.
 */
export const NEW_PARAM = 'new';

export function clearNewParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(NEW_PARAM)) return;
  url.searchParams.delete(NEW_PARAM);
  window.history.replaceState(window.history.state, '', url);
}
