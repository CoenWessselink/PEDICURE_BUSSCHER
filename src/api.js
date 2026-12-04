export async function api(path, options = {}) {
  const { body, headers = {}, ...rest } = options;
  const response = await fetch(path, {
    credentials: 'same-origin', ...rest,
    headers: { Accept: 'application/json', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
    ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
  });
  const type = response.headers.get('content-type') || '';
  const data = type.includes('application/json') ? await response.json() : { error: await response.text() };
  if (!response.ok) {
    // Signal expiry without retrying the request: the caller keeps its draft
    // and a successful sign-in must never repeat an earlier mutation.
    if (response.status === 401 && typeof window !== 'undefined' &&
        (String(path).startsWith('/api/admin/') || path === '/api/auth/password')) {
      window.dispatchEvent(new CustomEvent('joanne:session-expired'));
    }
    const error = new Error(data.error || 'De aanvraag kon niet worden verwerkt. Probeer het opnieuw.');
    error.status = response.status; error.code = data.code; error.details = data; throw error;
  }
  return data;
}
export const euros = (cents = 0) => new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' }).format(Number(cents || 0) / 100);
export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const formatDate = (date, options = {}) => date ? new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', ...options }).format(new Date(`${String(date).slice(0, 10)}T12:00:00`)) : '—';
