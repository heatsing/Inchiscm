// Fail closed if a developer tries to deploy local preview output.
const fs=require('node:fs'), assert=require('node:assert/strict');
const read=file=>fs.readFileSync('out/'+file,'utf8');
assert.match(read('robots.txt'),/^Allow: \/$/m);
assert.doesNotMatch(read('robots.txt'),/^Disallow: \/\s*$/m);
assert.match(read('robots.txt'),/^Sitemap: https:\/\/inchiscm\.com\/sitemap-index\.xml$/m);
assert.match(read('sitemap-index.xml'),/<sitemap><loc>https:\/\/inchiscm\.com\/sitemap\.xml<\/loc><\/sitemap>/);
assert.equal(read('sitemap-index.xml').match(/<sitemap>/g).length,10);
assert.equal(read('sitemap.xml').match(/<url>/g).length,6);
assert.equal(read('sitemap.xml').match(/<atom:link /g).length,9);
assert.doesNotMatch(read('sitemap.xml'),/xml-stylesheet|xhtml:|sitemap-(site|games)\.xml/);
assert.doesNotMatch(read('_headers'),/noindex|nofollow/i);
// AMP Bind starts its expression evaluator from a Blob in a dedicated worker.
assert.match(read('_headers'),/worker-src 'self' blob:;/);
assert.match(read('_headers'),/cdn\.ampproject\.org/);
assert.match(read('404.html'),/content="noindex,nofollow"/);
const names=fs.readdirSync('out',{recursive:true}).filter(n=>n.endsWith('.html')&&n!=='404.html');
assert.equal(names.length,2526+998);
let amp=0;
for(const n of names){
 const html=read(n);
 assert.doesNotMatch(html,/noindex|nofollow|The preview calculates|Analytics are off in this preview|\/_next\//i,n);
 assert.ok(html.includes('G-M2SG4928RK'),n);
 if(html.includes('lang="en" amp')){
   ++amp;
   assert.ok(html.includes('<amp-analytics type="gtag"'),n);
 }else{
   assert.ok(html.includes('/assets/analytics.js'),n);
 }
}
assert.equal(amp,1023);
assert.equal(names.filter(n=>n==='amp.html'||n.startsWith('amp/')).length,998);
assert.match(read('index.html'),/rel="amphtml" href="https:\/\/inchiscm.com\/amp"/);
assert.match(read('assets/analytics.js'),/G-M2SG4928RK/);
assert.match(read('index.html'),/class="length-result"/);
assert.match(read('height-converter.html'),/class="tb-panel"/);
assert.equal(JSON.parse(fs.readFileSync('cloudflare/.generated/redirects.json','utf8')).length,4181);
console.log('Release checks passed: 2526 canonical pages, 1023 AMP including 998 alternates, 4181 redirects');
