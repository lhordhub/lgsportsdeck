export function siteUrl() {
  const configured = import.meta.env.VITE_SITE_URL as string | undefined
  return (configured?.trim() || window.location.origin).replace(/\/+$/, '')
}