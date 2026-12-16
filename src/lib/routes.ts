export function resolveLensRoute(route: string, lensId: string): string {
  return route.replace("[lente]", lensId);
}
