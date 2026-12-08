/* eslint-disable @typescript-eslint/no-require-imports -- Node test runner uses CommonJS with tsx/cjs. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { ROLE_IDS: R } = require("../lib/auth/roles.ts");
const { detectPwaPlatform } = require("../lib/pwa/platform.ts");
const { routeAvailable, desktopToolsAvailable } = require("../lib/pwa/feature-availability.ts");
const restricted = {
 [R.ADMIN]: ["users", "groups", "repository", "reports", "activity-logs"].map(p => `/dashboard/admin/${p}`),
 [R.ADVISER]: ["/dashboard/adviser/submissions/12", "/dashboard/adviser/reports", "/dashboard/adviser/evaluation-criteria", "/dashboard/adviser/tracker?view=queue", "/dashboard/adviser/tracker?view=templates"]
};
test("mobile browser and installed profiles share role availability", () => {
 for (const platform of ["ios", "android"]) {
  for (const role of [R.ADMIN, R.ADVISER]) {
   for (const href of restricted[role]) assert.equal(routeAvailable(role, platform, href), false, href);
   for (const href of ["/dashboard/repository/1", "/dashboard/announcements", "/dashboard/settings", "/dashboard/guide", `/dashboard/${role === R.ADMIN ? "admin" : "adviser"}/notifications`]) assert.equal(routeAvailable(role, platform, href), true, href);
  }
  for (const href of ["groups", "submissions", "tracker?paper=1", "messages", ""]) assert.equal(routeAvailable(R.ADVISER, platform, `/dashboard/adviser/${href}`), true);
  assert.equal(desktopToolsAvailable(R.STUDENT, platform), true);
  for (const href of Object.values(restricted).flat()) assert.equal(routeAvailable(R.STUDENT, platform, href), true);
 }
});
test("desktop preserves all routes; unknown hints omit advanced controls", () => {
 for (const role of [R.ADMIN, R.ADVISER]) {
  for (const href of restricted[role]) assert.equal(routeAvailable(role, "desktop", href), true);
  assert.equal(desktopToolsAvailable(role, "unknown"), false);
 }
});
test("existing detection uses device hints, never viewport dimensions", () => {
 assert.equal(detectPwaPlatform({ userAgent: "Windows NT 10.0", maxTouchPoints: 10 }), "desktop");
 assert.equal(detectPwaPlatform({ userAgent: "Macintosh", maxTouchPoints: 5 }), "ios");
 assert.equal(detectPwaPlatform({ userAgent: "Android" }), "android");
 assert.equal(detectPwaPlatform({ userAgent: "iPhone" }), "ios");
});
