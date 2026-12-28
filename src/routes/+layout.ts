// The games run in the browser only, so nothing is rendered on a server. The build still writes one
// HTML file per page: its title, description and texts come from src/hooks.server.ts.
export const ssr = false;
export const prerender = true;
