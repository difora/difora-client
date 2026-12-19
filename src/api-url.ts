/** Bearer tokens must only be sent to a secure API origin (or local development). */
export function secureApiUrl(raw: string): string {
  const url = new URL(raw);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (
    (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error(
      'The API URL must use HTTPS (HTTP is allowed for loopback development), without credentials, query or fragment.',
    );
  return url.href.replace(/\/+$/, '');
}
