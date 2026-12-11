// src/app/routes.ts
//
// Route paths that more than one file needs: the router registers them,
// the sidebar links to them.

/**
 * The Well Tests group. Only Air lift has a page so far; the other four
 * are listed in the sidebar as "Soon". To build one, register its route
 * in App.tsx and drop `disabled` and `badge` from its menuItems.ts entry.
 */
export const WELL_TEST_ROUTES = {
  airLift: "/well-tests/air-lift",
  stepDrawdown: "/well-tests/step-drawdown",
  longTermPumping: "/well-tests/long-term-pumping",
  injection: "/well-tests/injection",
  tracer: "/well-tests/tracer",
} as const;

/** Where Air lift used to live; kept as a redirect for old bookmarks. */
export const LEGACY_AIRLIFT_ROUTE = "/airlift";
