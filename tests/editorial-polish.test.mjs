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
