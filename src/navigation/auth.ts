import { Session } from '../types';

export const AUTH_ROUTES = ['Login', 'Register', 'VendorRegister', 'ForgotPassword'];

/**
 * After signing in, a customer returns to whatever they were doing (e.g. a booking summary).
 * Vendors and admins start fresh at their own home.
 */
export function leaveAuth(nav: any, session: Session) {
  const keep = (nav.getState()?.routes ?? []).filter((r: { name: string }) => !AUTH_ROUTES.includes(r.name));
  const routes = session?.role === 'customer' && keep.length ? keep : [{ name: 'Main' }];
  nav.reset({ index: routes.length - 1, routes });
}
