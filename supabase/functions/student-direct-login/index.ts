import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';

/** Retired: student sign-in now requires the institutional Microsoft identity. */
Deno.serve((req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }

  return jsonResponse(
    { error: 'This sign-in method has been retired. Use Microsoft sign-in.' },
    410,
    {},
    req,
  );
});
