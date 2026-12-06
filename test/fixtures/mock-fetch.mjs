// Preload only: no network escapes, endpoint or production flags.
import assert from 'node:assert/strict';
import { appendFileSync } from 'node:fs';
globalThis.fetch = async (url,options) => {
  if (process.env.MOCK_FORBID_NETWORK === '1') throw new Error('Network forbidden');
  assert.match(url, /^https:\/\/api\.deepseek\.com\/v1\/tools\/(search|fetch)$/);
  assert.equal(options.headers.Authorization, 'Bearer dummy-test-key');
  assert.equal(options.redirect, 'error');
  const body = JSON.parse(options.body);
  if (url.endsWith('/search')) assert.equal(body.need_content, false);
  if (process.env.MOCK_REQUEST_LOG) appendFileSync(process.env.MOCK_REQUEST_LOG, JSON.stringify({url,body})+'\n');
  if (process.env.MOCK_STATUS) return new Response('upstream secret dummy-test-key',{status:Number(process.env.MOCK_STATUS)});
  if (process.env.MOCK_RAW) return new Response(process.env.MOCK_RAW);
  return new Response(url.endsWith('/search') ? JSON.stringify({results:[{
    title:'Title [one]',url:'https://example.com/?a=1',snippet:'short',summary:'Summary.',content:'',
    site_name:null,site_icon:null,date:null,rerank_score:2.8,authority:4,
  }]}) : JSON.stringify({title:'Article',content:process.env.MOCK_LARGE ? 'x'.repeat(1024*1024) : '# Body\n\na😀b'}));
};
