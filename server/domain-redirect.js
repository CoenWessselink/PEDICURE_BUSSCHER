const SOURCE_HOST = 'www.joannebusscherpedicure.nl';
const CANONICAL_ORIGIN = 'https://joannebusscherpedicure.nl';

export default {
  fetch(request) {
    const source = new URL(request.url);
    if (!['http:', 'https:'].includes(source.protocol) || source.host !== SOURCE_HOST) {
      return new Response('Niet gevonden.', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }

    // Set path and query separately: a path beginning with // must never become
    // a new authority, and query parameters cannot override the fixed origin.
    const destination = new URL(CANONICAL_ORIGIN);
    destination.pathname = source.pathname;
    destination.search = source.search;
    return new Response(null, {
      status: 308,
      headers: {
        Location: destination.href,
        'Strict-Transport-Security': 'max-age=2592000',
      },
    });
  },
};
