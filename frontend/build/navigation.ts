// Workbox matches the pathname plus the query. Cloudflare Access must receive
// its callback to set the application cookie before Securo loads.
export const navigateFallbackDenylist = [/^\/api\//, /^\/i\//, /^\/cdn-cgi(?:\/|\?|$)/]
