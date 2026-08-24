const ADMIN_SECURITY_ROUTES = [
  '/administration',
  '/configuration',
  '/parametres/profil',
] as const;

export function canAdminSecurityAccessRoute(pathname: string): boolean {
  return ADMIN_SECURITY_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}
