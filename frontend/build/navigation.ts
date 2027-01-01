// Workbox matches the pathname plus the query. Cloudflare Access must receive
// its callback to set the application cookie before Securo loads.
// A renewal must reach the network even if the login shell is cached.
export const navigateFallbackDenylist = [/^\/api\//, /^\/i\//, /^\/cdn-cgi(?:\/|\?|$)/, /^\/login\?renew-access=1$/]
