/*
 * Service booking flow <-> garage. The booking page sends a customer without a car to
 * /account/garage?add=1&return=<booking page>; after adding a car the garage sends them back with ?car=<new id>.
 */

/** Only an in-app service booking page may be the return target (no open redirects). */
export function safeServiceReturn(value) {
  return typeof value === 'string' && value.startsWith('/account/service-bookings/new') && !value.startsWith('//')
    ? value : null;
}

/** The return path with the new car selected, keeping its other parameters (for example ?service=). */
export function withCar(path, cvId) {
  const url = new URL(path, 'http://app.local');
  url.searchParams.set('car', String(cvId));
  return `${url.pathname}${url.search}`;
}
