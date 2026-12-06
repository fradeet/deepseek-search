import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '../.test-build/client.js';
import { retryDelay } from '../.test-build/retry.js';
import { SearchResponseSchema } from '../.test-build/schemas/search.js';
const body = {query:'x',count:1,need_content:false};
const run = (deps, options = {}) => createClient(deps)('search', body, SearchResponseSchema,{timeout:1000,retries:1,...options}, 'dummy');
test('fixed origin, authorization, redirect policy and raw bytes', async () => {
  const raw = ' { "results" : [], "unknown": 7 } \n';
  const r = await run({ fetch: async (url,o) => {
    assert.equal(url,'https://api.deepseek.com/v1/tools/search'); assert.equal(o.method,'POST');
    assert.equal(o.headers.Authorization,'Bearer dummy'); assert.equal(o.headers['Content-Type'],'application/json');
    assert.equal(o.redirect,'error'); assert.deepEqual(JSON.parse(o.body),body);
    return new Response(raw);
  }});
  assert.equal(r.raw.toString(),raw); assert.deepEqual(r.data.results,[]);
});
for (const [status,code,exit,retry] of [[400,'API_ERROR',1,false],[401,'AUTHENTICATION_FAILED',3,false],
  [402,'INSUFFICIENT_BALANCE',4,false],[403,'FETCH_DENIED',7,false],[404,'FETCH_UNAVAILABLE',7,false],
  [408,'TIMEOUT',6,true],[429,'RATE_LIMITED',5,true],[500,'API_ERROR',1,true],[504,'TIMEOUT',6,true]]) {
  test(`HTTP ${status} maps and retries only eligible responses`,async () => {
    let calls = 0; const waits=[];
    await assert.rejects(run({fetch:async () => {calls++;return new Response('non-json secret',{status});},
      sleep:async ms => {waits.push(ms);},random:()=>0}), e => e.code===code && e.exitCode===exit && e.retryable===retry && !e.message.includes('secret'));
    assert.equal(calls,retry?2:1); assert.equal(waits.length,retry?1:0);
  });
}
test('retry limit and Retry-After seconds, date and >60 seconds',async () => {
  assert.equal(retryDelay('2',0,0,0),2000);
  assert.equal(retryDelay('Thu, 01 Jan 1970 00:00:03 GMT',0,0,0),3000);
  assert.equal(retryDelay('invalid',10,0,1),10000);
  let calls=0;
  await assert.rejects(run({fetch:async()=>{calls++;return new Response('',{status:429,headers:{'retry-after':'61'}});},sleep:async()=>assert.fail()}));
  assert.equal(calls,1);
  calls=0;
  await assert.rejects(run({fetch:async()=>{calls++;return new Response('',{status:500});},sleep:async()=>{}},{retries:5}));
  assert.equal(calls,6);
});
test('network failure, redirect failure and local timeout are not retried',async () => {
  let calls=0;
  await assert.rejects(run({fetch:async()=>{calls++;throw new TypeError('dummy secret');}}),{code:'NETWORK_ERROR'});
  assert.equal(calls,1);
  await assert.rejects(run({fetch:async (_u,o)=>new Promise((_resolve,reject)=>{
    o.signal.addEventListener('abort',()=>reject(new Error('abort')));
  })},{timeout:5}),{code:'TIMEOUT'});
});
test('body timeout includes reading; malformed, oversized and schema-invalid successes fail',async () => {
  for (const raw of ['<html/>','{}','{"results":[{}]}'])
    await assert.rejects(run({fetch:async()=>new Response(raw)}),{code:'INVALID_RESPONSE'});
  await assert.rejects(run({fetch:async()=>new Response('0123456789'),maxBytes:5}),{code:'INVALID_RESPONSE'});
  await assert.rejects(run({fetch:async (_u,o)=>new Response(new ReadableStream({start(c){
    o.signal.addEventListener('abort',()=>c.error(new Error('aborted')));
  }}))},{timeout:5}),{code:'TIMEOUT'});
});
test('client cancels retryable response bodies before sleeping',async()=>{
  let canceled=false;let calls=0;
  const r=await run({fetch:async()=>{
    calls++;
    if(calls===1) return new Response(new ReadableStream({cancel(){canceled=true;}}),
      {status:429,headers:{'retry-after':'0'}});
    return new Response('{"results":[]}');
  },sleep:async ms=>{assert.ok(canceled);assert.equal(ms,0);}});
  assert.deepEqual(r.data.results,[]);assert.equal(calls,2);
});
test('a body cancellation failure does not replace the known HTTP status',async()=>{
  await assert.rejects(run({fetch:async()=>new Response(new ReadableStream({cancel(){
    throw new Error('broken transport');
  }}),{status:401})}),{code:'AUTHENTICATION_FAILED',status:401});
});
