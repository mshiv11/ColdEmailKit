export const getPageTypeFromPathname = (path: string) => {
  if (path === "/") return "home"
  if (path.startsWith("/categories")) return "category"
  if (path.startsWith("/tools")) return "tool"
  if (path.startsWith("/blog")) return "blog"
  if (path.startsWith("/alternatives")) return "alternatives"
  if (path.startsWith("/deals")) return "deals"
  if (path.startsWith("/integrations")) return "integrations"
  return "other"
}
