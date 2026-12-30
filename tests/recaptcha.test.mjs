import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import worker from "../cloudflare/worker.mjs";

const origin = "https://inchiscm.com";
const policy = readFileSync(new URL("../public/_headers", import.meta.url), "utf8")
  .match(/Content-Security-Policy: (.*)/)[1];
const home = "<html><head></head><body>Converter</body></html>";
const env = {
  RECAPTCHA_SITE_KEY: "mock_public-site-key", RECAPTCHA_SECRET_KEY: "private_test_fixture",
  ASSETS: { fetch: async request => request.url.includes("/api/") ? new Response(null, {status:404}) :
    new Response(home, { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": policy } }) },
};
const token = "simulated-token-from-test";
const post = (body=token, headers={}, config=env) => worker.fetch(
  new Request(origin + "/api/recaptcha", { method:"POST", headers:{Origin:origin, ...headers}, body }), config);

test("Only a configured, canonical HTML homepage gets a public key and expanded CSP", async t => {
  for (const [url,config,method] of [
    [origin, {...env,RECAPTCHA_SITE_KEY:""}], [origin, {...env,RECAPTCHA_SECRET_KEY:""}],
    [origin, {...env,RECAPTCHA_SITE_KEY:'test"><script>'}], [origin, env, "HEAD"],
    [origin + "/170-cm-in-inches",env], [origin + "/length-converter",env], ["https://preview.invalid/",env],
  ]) {
    const res = await worker.fetch(new Request(url, {method}), config);
    assert.equal(res.headers.get("Content-Security-Policy"), policy);
    assert.equal(await res.text(), home);
  }
  globalThis.HTMLRewriter = class {
    on(name, handler) { assert.equal(name, "head"); this.handler = handler; return this; }
    async transform(response) {
      let html = await response.text();
      this.handler.element({append(markup, options) {
        assert.equal(options.html,true);
        html = html.replace("</head>", markup + "</head>");
      }});
      return new Response(html,{headers:response.headers});
    }
  };
  t.after(() => {delete globalThis.HTMLRewriter;});
  const res = await worker.fetch(new Request(origin),env);
  const html = await res.text(), csp = res.headers.get("Content-Security-Policy");
  assert.ok(html.includes('src="/assets/recaptcha.js" data-sitekey="mock_public-site-key"'));
  assert.ok(!html.includes(env.RECAPTCHA_SECRET_KEY));
  assert.match(csp,/script-src [^;]*https:\/\/www.google.com\/recaptcha\/ https:\/\/www.gstatic.com\/recaptcha\//);
  assert.match(csp,/frame-src 'self' https:\/\/www.google.com\/recaptcha\/ https:\/\/recaptcha.google.com\/recaptcha\//);
  assert.match(csp,/connect-src [^;]*https:\/\/www.google.com\/recaptcha\//);
  assert.ok(policy.split("; ").every(rule=>csp.includes(rule)));
});

test("Invalid or oversized requests never reach the provider", async t => {
  const provider = t.mock.method(globalThis,"fetch",async () => Response.error());
  assert.equal((await post(token,{}, {...env,RECAPTCHA_SECRET_KEY:""})).status,404);
  assert.equal((await worker.fetch(new Request(origin+"/api/recaptcha"),env)).status,405);
  assert.equal((await post(token,{Origin:"https://elsewhere.invalid"})).status,403);
  assert.equal((await post(token,{"Sec-Fetch-Site":"cross-site"})).status,403);
  assert.equal((await post(token,{"Content-Type":"application/json"})).status,400);
  assert.equal((await post("not a token")).status,400);
  assert.equal((await post("X".repeat(8193))).status,413);
  assert.equal(provider.mock.callCount(),0);
});

test("Validate v3 results without returning tokens or scores, even on provider failures", async t => {
  const valid = {success:true, hostname:"inchiscm.com", action:"homepage", score:0};
  let data = valid;
  const provider = t.mock.method(globalThis,"fetch",async () => Response.json(data));
  const verify = async status => {
    const res = await post();
    assert.equal(res.status,status);
    assert.equal(res.headers.get("Cache-Control"),"no-store");
    assert.equal(await res.text(),"");
  };
  await verify(204);
  const [url,init] = provider.mock.calls[0].arguments;
  assert.equal(url,"https://www.google.com/recaptcha/api/siteverify");
  assert.equal(init.method,"POST");
  assert.deepEqual(Object.fromEntries(init.body),{secret:env.RECAPTCHA_SECRET_KEY,response:token});
  for (const invalid of [{action:"other"},{hostname:"other.invalid"},{success:false},{score:2},
      {score:"0.9"},{score:null},{"error-codes":["Over free quota."]}]) {
    data = {...valid,...invalid};
    await verify(400);
  }
  provider.mock.mockImplementation(async()=>{throw new Error("offline");});
  await verify(502);
});

test("Defer until idle, assess homepage once, send only a token", async t => {
  const source = readFileSync(new URL("../static/recaptcha.js",import.meta.url),"utf8");
  const idle=[],posts=[],actions=[];
  const tag = '<script data-sitekey="mock_public-site-key">'+source+'</script>';
  const {window:w} = new JSDOM('<input value="never-send-this">'+tag+tag,{
    url:origin+"/#value=120",runScripts:"dangerously",beforeParse(win) {
      win.requestIdleCallback=fn=>idle.push(fn);
      win.fetch=async (...args)=>posts.push(args);
      win.grecaptcha={ready:fn=>fn(),execute:(key,options)=>{actions.push([key,options.action]);return token;}};
    }
  });
  t.after(()=>w.close());
  assert.equal(w.document.querySelector("script[src]"),null);
  idle.forEach(fn=>fn());
  const scripts=w.document.querySelectorAll("script[src]");
  assert.equal(scripts.length,1);
  assert.equal(scripts[0].src,"https://www.google.com/recaptcha/api.js?render="+env.RECAPTCHA_SITE_KEY);
  for(let i=0;i<2;i++)scripts[0].dispatchEvent(new w.Event("load"));
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(actions,[[env.RECAPTCHA_SITE_KEY,"homepage"]]);
  assert.deepEqual(posts.map(([url,opts])=>[url,opts.method,opts.body]),[["/api/recaptcha","POST",token]]);
});
