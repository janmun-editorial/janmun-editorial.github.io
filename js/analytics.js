/* JANMUN optional public-page analytics. Use ONLY the public Web Analytics site token.
 * Never store API tokens, account credentials or passwords here.
 * Keep enabled false until operator approves activation and reviews privacy disclosure.
 */
(() => {
  "use strict";
  const config = Object.freeze({enabled: false, siteToken: ""});
  const location = window.location;
  const nav = window.navigator;
  if (!config.enabled || !/^[a-f0-9]{32}$/i.test(config.siteToken)) return;
  if (location.protocol !== "https:" || location.hostname !== "janmun-editorial.github.io") return;
  if (nav.globalPrivacyControl === true || [nav.doNotTrack, window.doNotTrack, nav.msDoNotTrack].some(v => v === "1" || v === "yes")) return;
  if (location.hash && location.hash !== "#main") return;
  // Query parameters can carry sensitive text. Count only clean URLs or known archive filters.
  if (location.search && !/^\?category=(?:project|journal)$/.test(location.search)) return;
  const route = document.documentElement.dataset.startRoute;
  if (!route || route === "saved" || route === "submission") return;
  const path = location.pathname.replace(/index\.html$/, "").replace(/\/$/, "") || "/";
  const expected = route === "home" ? "/" : "/" + route;
  if (path !== expected || !/^(?:\/|\/[a-z0-9-]+(?:\/[a-z0-9-]+)?)$/.test(path)) return;
  if (document.querySelector("script[data-cf-beacon]")) return;
  const beacon = document.createElement("script");
  beacon.src = "https://static.cloudflareinsights.com/beacon.min.js";
  beacon.defer = true;
  beacon.setAttribute("data-cf-beacon", JSON.stringify({token: config.siteToken, spa: false}));
  document.head.appendChild(beacon);
})();
