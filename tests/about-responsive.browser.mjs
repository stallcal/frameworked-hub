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
        if([320,390,820,1366].includes(width)){
          for(const slug of ["bragg","scherrer","reagent-ratios"]){
            await page.goto("http://127.0.0.1:"+server.address().port+"/tools/"+slug+"/");
            await page.evaluate(async()=>{await document.fonts.ready;});
            const header=page.locator(".fw-site-header");
            const menu=header.locator(".fw-mobile-menu");
            const name=header.locator(".fw-brand-text strong");
            const bounds=await header.evaluate(e=>{const h=e.getBoundingClientRect(),b=e.querySelector(".fw-brand-text strong").getBoundingClientRect();return {left:h.left,right:h.right,brandLeft:b.left,brandRight:b.right,viewport:innerWidth};});
            assert.ok(bounds.left>=-1&&bounds.right<=bounds.viewport+1,slug+" "+tag+" header fits");
            assert.ok(bounds.brandRight<=bounds.right+1,slug+" "+tag+" wordmark fits");
            if(width<=900){
              assert.ok(await menu.isVisible(),slug+" "+tag+" mobile menu");
              await menu.locator("summary").click();
              for(const label of ["Home","Tools","Explore","About"])assert.ok(await menu.getByRole("link",{name:label,exact:true}).isVisible(),slug+" "+label);
              const box=await menu.locator("nav").boundingBox();
              assert.ok(box.x>=-1&&box.x+box.width<=width+1,slug+" "+tag+" menu fits");
              await menu.locator("summary").click();
            }else{
              assert.ok(await header.locator(".fw-primary-nav").isVisible(),slug+" desktop menu");
              assert.equal(await header.locator(".fw-primary-nav [aria-current]").textContent(),"Tools");
            }
            await page.screenshot({path:"test-artifacts/editorial-polish/"+slug+"-"+tag+".png"});
          }
          await page.goto("http://127.0.0.1:"+server.address().port+"/tools/");
          assert.equal(await page.locator(".workbench-group").count(),5);
          assert.equal(await page.locator(".workbench-group .chapter-link").count(),12);
          assert.equal(await page.locator(".workbench-jump a").count(),5);
          assert.equal(await page.locator(".workbench-secondary a").getAttribute("href"),"/tools/quantum/");
          const fits=await page.locator(".workbench-group .chapter-link").evaluateAll(cards=>cards.every(e=>{const b=e.getBoundingClientRect();return b.left>=-1&&b.right<=innerWidth+1;}));
          assert.ok(fits,tag+" workbench cards fit");
          await page.screenshot({path:"test-artifacts/editorial-polish/workbench-"+tag+".png",fullPage:true});
        }
      }finally{await context.close()}
    }
  }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
});
