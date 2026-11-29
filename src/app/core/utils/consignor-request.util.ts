/**
 * true si la URL pertenece al portal de consignadores (login/refresh/logout propios, o cualquier
 * endpoint de datos del portal) — usado por los interceptores de token/error para decidir si
 * deben usar ConsignorAuthService en vez de AuthService.
 */
export function isConsignorPortalRequest(url: string): boolean {
  return url.includes('/ConsignorAuth') || url.includes('/consignor-portal');
}
