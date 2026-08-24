/** Détermine l’unique entrée active sans confondre une page d’accueil et ses sous-routes. */
export function isNavigationItemActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href === '/' || href === '/administration') return false;
  if (pathname.endsWith('/nouveau')) return false;
  return pathname.startsWith(`${href}/`);
}
