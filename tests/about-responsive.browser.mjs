import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,mkdir} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {webkit} from "playwright";
const root=resolve("public-production");
const types={".html":"text/html",".css":"text/css",".js":"text/javascript",".svg":"image/svg+xml",".woff2":"font/woff2",".png":"image/png"};
test("About hero preserves the complete Frameworked wordmark on phones, iPads and desktop",async()=>{
  const server=createServer(async(req,res)=>{
    try{
      const u=new URL(req.url,"http://localhost");
      let path=resolve(root,"."+decodeURIComponent(u.pathname));
      if(path!==root&&!path.startsWith(root+sep))throw Error("Invalid path");
      if(!extname(path))path=resolve(path,"index.html");
      const body=await readFile(path);
      res.writeHead(200,{"Content-Type":types[extname(path)]||"application/octet-stream"});res.end(body);
    }catch{res.writeHead(404);res.end();}
  });
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  let browser;
  try{
    browser=await webkit.launch();
    await mkdir("test-artifacts/editorial-polish",{recursive:true});
    for(const [width,height] of [[320,568],[390,844],[768,1024],[820,1180],[1024,768],[1180,820],[1366,1024],[1536,913]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width<=1180,hasTouch:width<=1180,deviceScaleFactor:1});
      try{
        const page=await context.newPage();
        await page.goto("http://127.0.0.1:"+server.address().port+"/about/");
        await page.evaluate(async()=>{await document.fonts.ready;});
        const info=await page.locator(".fw-about-wordmark").evaluate(e=>{
          const r=document.createRange();r.selectNodeContents(e);
          const text=r.getBoundingClientRect(),copy=e.closest(".fw-about-hero-copy").getBoundingClientRect();
          return {text:e.textContent,lines:r.getClientRects().length,left:text.left,right:text.right,copyLeft:copy.left,copyRight:copy.right,viewport:innerWidth,whiteSpace:getComputedStyle(e).whiteSpace,fontReady:document.fonts.check('700 40px Libron')};
        });
        const tag=width+"x"+height;
        assert.equal(info.text,"Frameworked.",tag+" brand name");
        assert.equal(info.lines,1,tag+" wordmark remains a single line");
        assert.equal(info.whiteSpace,"nowrap",tag+" whitespace");
        assert.ok(info.fontReady,tag+" Libron loaded");
        assert.ok(info.left>=info.copyLeft-1&&info.right<=info.copyRight+1,tag+" text fits column "+JSON.stringify(info));
        assert.ok(info.left>=0&&info.right<=info.viewport+1,tag+" visible wordmark");
        await page.screenshot({path:"test-artifacts/editorial-polish/about-"+tag+".png",fullPage:true});
      }finally{await context.close()}
    }
  }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
});
