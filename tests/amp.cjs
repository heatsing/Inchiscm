const fs=require('node:fs'), validator=require('amphtml-validator');
(async()=>{
 const v=await validator.getInstance(process.env.AMP_VALIDATOR_JS || undefined);
 const urls=JSON.parse(fs.readFileSync('review/amp-pages.json'));
 const failures=new Map();
 let num=0;
 for(const p of urls) {
   const page=fs.readFileSync('out'+p+'.html','utf8');
   const result=v.validateString(page);
   if(result.status!=='PASS')num++;
   for(const err of result.errors){
     let key=err.severity+' '+err.message;
     if(!failures.has(key))failures.set(key,{path:p,line:err.line,col:err.col,count:0});failures.get(key).count++;
   }
 }
 console.log('AMP validation:',urls.length-num,'of',urls.length,'passed');
 console.log([...failures.entries()].slice(0,15));
 if(num)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
