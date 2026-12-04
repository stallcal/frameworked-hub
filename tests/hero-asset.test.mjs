import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = p => readFileSync(p,"utf8");
const home = read("layouts/index.html");
const base = read("layouts/_default/baseof.html");
const svg = read("static/images/frameworked-b8.svg");
const brand = read("static/css/frameworked-brand.css");
const icon = readFileSync("assets/images/frameworked-b8-icon.png");
test("The homepage and header share the vector B8 with all eight original node colors", () => {
  for (const template of [home,base]) assert.match(template,/\/images\/frameworked-b8\.svg/);
  assert.equal((svg.match(/<circle\b/g)||[]).length,8);
  for(const color of ["8DB5E3","F29F8D","9AC7AB","BBA8D6","D5BD78","79B7BA","CEA0B6","DBAD87"]) assert.match(svg,new RegExp(color,"i"));
  assert.doesNotMatch(svg,/<image\b/,"mark contains vector shapes, not a raster image");
  assert.match(home,/width="1024" height="1024"/);
});
test("The shell and standalone tools share the palette", () => {
  assert.match(brand,/--fw-paper:\s*#f2efe7/i);
  assert.match(brand,/--fw-carbon:\s*#252722/i);
  for (const template of [base,...["bragg","scherrer","reagent-ratios"].map(t=>read("static/tools/"+t+"/index.html"))]) assert.match(template,/\/css\/frameworked-brand\.css/);
  for (const t of ["bragg","scherrer","reagent-ratios"]) assert.match(read("static/tools/"+t+"/index.html"),/src="\/images\/frameworked-b8\.svg"/);
  assert.match(base,/rel="apple-touch-icon"/);
  assert.match(base,/"32x png"/);
  assert.match(base,/"180x png"/);
  assert.equal(icon.readUInt32BE(16),1024);
});
