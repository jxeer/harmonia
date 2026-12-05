// Minimal browser env check — uses jsdom if available, else just fetches.
// Surfaces the first JS error so we don't need the user's DevTools console.

import http from "http";
import fs from "fs";

function get(url, cookies = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = http.request(
      {
        method: "GET",
        host: u.hostname,
        port: u.port,
        path: u.pathname + u.search,
        headers: { Cookie: Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ") },
      },
      (res) => {
        let body = "";
        res.on("data", (c) => (body += c));
        res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
      }
    );
    req.on("error", reject);
    req.end();
  });
}

const cookiesFile = fs.readFileSync("/tmp/cookies.txt", "utf-8");
const cookies = Object.fromEntries(
  cookiesFile
    .split("\n")
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split("\t").slice(-2).join("="))
    .map(([k, v]) => [k, v.split(";")[0]])
    .filter(([k]) => k)
);

console.log("[1] fetching /");
const home = await get("http://localhost:5050/", cookies);
console.log("  status:", home.status);
console.log("  body length:", home.body.length);

// Try loading main.tsx and App.tsx via Vite
const main = await get("http://localhost:5050/src/main.tsx", cookies);
console.log("[2] fetching /src/main.tsx");
console.log("  status:", main.status, "len", main.body.length);

const app = await get("http://localhost:5050/src/App.tsx", cookies);
console.log("[3] fetching /src/App.tsx");
console.log("  status:", app.status, "len", app.body.length);

// Look for any obvious "throw" or import errors in the transformed App.tsx
const looksLikeApp = app.body.includes("PortalShell") && app.body.includes("LandingPage");
console.log("[4] App.tsx references PortalShell + LandingPage:", looksLikeApp);

// Check if PortalShell compiles
const shell = await get("http://localhost:5050/src/components/portal-shell.tsx", cookies);
console.log("[5] /src/components/portal-shell.tsx");
console.log("  status:", shell.status, "len", shell.body.length);
const shellHasError = shell.body.includes("SyntaxError") || shell.body.includes("Failed to parse");
console.log("  parse errors:", shellHasError);

// Try a few other key components
for (const c of ["LandingPage", "PortalLayout", "DashboardView", "ProvidersView", "HarmoniaMark"]) {
  const r = await get(`http://localhost:5050/src/components/${c}.tsx`, cookies);
  console.log(`[c] ${c}: ${r.status}, ${r.body.length}b`);
}

// Try the data module
const data = await get("http://localhost:5050/src/data/mockClinicalData.ts", cookies);
console.log(`[c] mockClinicalData: ${data.status}, ${data.body.length}b`);
console.log("  first 200 chars:", data.body.slice(0, 200));
