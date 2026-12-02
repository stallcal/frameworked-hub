import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const about=readFileSync("layouts/about/single.html","utf8");
const css=readFileSync("assets/css/about-neo-refresh.css","utf8");
const home=readFileSync("layouts/index.html","utf8");
const tools=readFileSync("layouts/tools/list.html","utf8");
const explore=readFileSync("layouts/explore/list.html","utf8");
test("About wordmark is an indivisible line scaled to the copy column",()=>{
  assert.match(about,/class="fw-about-wordmark">Frameworked\.<\/span>/);
  assert.match(css,/\.fw-about-hero-copy\s*\{[^}]*container-type:\s*inline-size/);
  assert.match(css,/font-size:\s*clamp\([^;]*cqi/);
  assert.match(css,/\.fw-about-hero h1 \.fw-about-wordmark\s*\{[^}]*white-space:\s*nowrap/);
  assert.match(css,/@media \(max-width: 900px\)/);
});
test("editorial polish removes ornamental numbering without removing useful content",()=>{
  assert.doesNotMatch(about,/THE APPROACH \/ 01|THE STORY \/ 02|KEEP EXPLORING \/ 03|fw-about-feature-top|fw-about-feature-footer|fw-about-next-number/);
  assert.match(about,/\{\{ \.Content \}\}/);
  assert.match(about,/Follow the evidence\./);
  assert.match(about,/Explore the tools/);
  assert.doesNotMatch(home,/fw-neo-art-caption|fw-feature-eyebrow/);
  assert.match(home,/Featured explorers/);
  assert.match(home,/Explore by topic/);
  assert.match(tools,/range site\.Data\.workbench\.groups/);
  assert.match(tools,/\/tools\/quantum\//);
  assert.doesNotMatch(explore,/01 \/ ONLINE|02 \/ IN PERSON/);
  assert.match(explore,/Public beta/);
});

test("standalone tools use the same responsive navigation and retain scientific notes",()=>{
  const headerCss=readFileSync("static/css/frameworked-standalone-header.css","utf8");
  for(const slug of ["bragg","scherrer","reagent-ratios"]){
    const h=readFileSync("static/tools/"+slug+"/index.html","utf8");
    const header=h.match(/<header class="fw-site-header">[\s\S]*?<\/header>/)?.[0]||"";
    assert.ok(header,slug);
    assert.match(header,/class="fw-mobile-menu"/);
    assert.match(header,/class="fw-brand-text"/);
    assert.match(header,/src="\/images\/frameworked-mark.png"/);
    for(const route of ["/","/tools/","/explore/","/about/"])
      assert.equal(header.split('href="'+route+'"').length-1,route==="/"?3:2,slug+" "+route);
    assert.doesNotMatch(header,/href="\/articles\/"/);
    assert.match(h,/frameworked-standalone-header.css/);
    assert.match(h,/frameworked-tool-polish.css/);
  }
  assert.match(headerCss,/@media \(max-width: 900px\)/);
  assert.match(readFileSync("static/tools/bragg/index.html","utf8"),/not an experimental PXRD pattern/);
  assert.match(readFileSync("static/tools/scherrer/index.html","utf8"),/not particle diameter/);
  assert.match(readFileSync("static/tools/reagent-ratios/index.html","utf8"),/not necessarily balanced reaction coefficients/);
  assert.match(tools,/class="workbench-jump"/);
});
