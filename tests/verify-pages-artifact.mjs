import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
const required=["dist/index.html","dist/lessons.html","dist/learning-path.html","dist/about.html","dist/lab.html","dist/tools.html","dist/tools.js","dist/tools.css","dist/manifest.webmanifest","dist/sw.js","dist/lab.js","dist/lab-upgrade.css","dist/nav.js","dist/styles.css","dist/lessons.js","dist/site.js","dist/public/favicon.svg","dist/robots.txt","dist/sitemap.xml","dist/.nojekyll","dist/googlec50a5bcbd00591da.html"];
for(const file of required){assert.ok(existsSync(file),`deployment artifact missing ${file}`);if(!file.endsWith(".nojekyll"))assert.ok(statSync(file).size>0,`empty artifact ${file}`);}
for(const page of ["index.html","lessons.html","learning-path.html","lab.html","tools.html","about.html"]){const content=readFileSync(`dist/${page}`,"utf8");assert.match(content,/href="styles\.css"/);}
const lab=readFileSync("dist/lab.html","utf8");assert.match(lab,/lab-upgrade\.css/);assert.match(readFileSync("dist/lab.js","utf8"),/sameResult/);
const sitemap=readFileSync("dist/sitemap.xml","utf8");for(const page of ["","lessons.html","learning-path.html","lab.html","tools.html","about.html"])assert.ok(sitemap.includes(`https://shreebalaji767.github.io/BLINK/${page}`));
for(const excluded of ["package.json",".env.example","app","components","supabase","computer","app-social-requests.js","app.js"])assert.ok(!existsSync(`dist/${excluded}`),`unrelated source published: ${excluded}`);
console.log("Query School production Pages artifact checks passed.");
