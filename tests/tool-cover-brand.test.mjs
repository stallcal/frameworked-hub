import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const css=read('assets/css/brand-refresh.css');
const data=JSON.parse(read('data/workbench.json'));
const rgb=h=>h.match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
const L=h=>rgb(h).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
test('each cover family has a distinct fill and contrasting ink',()=>{
 const washes=new Set();
 for(const name of [...data.groups.map(g=>g.id),'quantum']){
  const m=css.match(new RegExp('data-tool-family="'+name+'"\\]\\s*\\{[^}]+--fw-cover-wash: #([a-f0-9]+); --fw-cover-ink: #([a-f0-9]+);','i'));
  assert.ok(m,name);
  const [,wash,ink]=m;washes.add(wash);assert.ok((L(wash)+.05)/(L(ink)+.05)>=4.5,name+' editorial contrast');
 }
 assert.equal(washes.size,6);
});
test('both feature covers and directory cards use the same scoped family hook',()=>{
 assert.match(read('layouts/tools/list.html'),/data-tool-family="{{ \.id }}"/);
 assert.match(read('layouts/tools/quantum.html'),/data-tool-family="quantum"/);
 assert.match(read('layouts/index.html'),/fw-feature-bragg" data-tool-family="crystallography"/);
 assert.match(read('layouts/index.html'),/data-tool-family="spectroscopy"/);
 assert.match(read('layouts/partials/tool-link.html'),/var\(--fw-cover-ink,/);
 assert.match(css,/\.mini-tool-art[^{}]*\{[\s\S]*?background: var\(--fw-cover-wash\)/);
});

test('feature buttons keep white text on the dark family accent',()=>{
 assert.match(css,/\.fw-feature-open \{\s*background: var\(--fw-cover-ink\);\s*color: #fff;/);
});
