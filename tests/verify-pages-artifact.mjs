import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";

const required = [
  "dist/index.html",
  "dist/styles.css",
  "dist/app-social-requests.js",
  "dist/public/favicon.svg",
  "dist/robots.txt",
  "dist/sitemap.xml",
  "dist/.nojekyll",
  "dist/googlec50a5bcbd00591da.html",
];

for (const file of required) {
  assert.ok(existsSync(file), `deployment artifact is missing ${file}`);
  if (!file.endsWith(".nojekyll")) {
    assert.ok(statSync(file).size > 0, `deployment artifact file is empty: ${file}`);
  }
}

const html = readFileSync("dist/index.html", "utf8");
assert.match(html, /href="styles\.css"/, "HTML must load the staged stylesheet");
assert.match(html, /src="app-social-requests\.js\?v=[a-f0-9]+"/, "HTML must load the staged active application");
assert.match(html, /public\/favicon\.svg/, "HTML must load the staged favicon");

const robots = readFileSync("dist/robots.txt", "utf8");
assert.match(robots, /Allow: \/\n/, "robots.txt must allow public pages");
assert.match(robots, /https:\/\/shreebalaji767\.github\.io\/BLINK\/sitemap\.xml/, "robots.txt must reference the production sitemap");

const sitemap = readFileSync("dist/sitemap.xml", "utf8");
assert.ok(sitemap.includes("https://shreebalaji767.github.io/BLINK/"), "sitemap must use the production Pages URL");

for (const excluded of ["package.json", ".env.example", "app", "components", "supabase", "computer"]) {
  assert.ok(!existsSync(`dist/${excluded}`), `non-site source must not be published: ${excluded}`);
}

console.log("BLINK production Pages artifact checks passed.");
