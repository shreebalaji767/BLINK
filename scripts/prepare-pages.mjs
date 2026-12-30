import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";

const siteUrl = "https://shreebalaji767.github.io/BLINK/";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/public", { recursive: true });

for (const file of [
  "index.html", "lessons.html", "learning-path.html", "about.html", "lessons.js", "site.js",
  "lab.html", "lab.js", "lab-upgrade.css", "nav.js", "styles.css", "tools.html", "tools.js", "tools.css", "manifest.webmanifest", "sw.js",
   "googlec50a5bcbd00591da.html", ".nojekyll",
]) copyFileSync(file, `dist/${file}`);

copyFileSync("public/favicon.svg", "dist/public/favicon.svg");
writeFileSync("dist/robots.txt", "User-agent: *\nAllow: /\nSitemap: https://shreebalaji767.github.io/BLINK/sitemap.xml\n");
writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${["", "lessons.html", "learning-path.html", "lab.html", "tools.html", "about.html"].map(page => `<url><loc>${siteUrl}${page}</loc></url>`).join("")}</urlset>\n`);
console.log("Prepared the Query School static teaching site in dist/.");
