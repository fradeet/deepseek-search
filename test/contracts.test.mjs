import test from 'node:test';
import assert from 'node:assert/strict';
import { QuerySchema, CountSchema, TimeoutSchema, IpSchema, DomainSchema, DateSchema, UrlSchema } from '../.test-build/schemas/common.js';
import { SearchResponseSchema, SearchOptionsSchema, SearchRequestSchema } from '../.test-build/schemas/search.js';
import { FetchOptionsSchema } from '../.test-build/schemas/fetch.js';
import { buildQuery, normalizeSearch, normalizeFetch } from '../.test-build/query.js';
export const result = { title:'Title', url:'https://example.com', snippet:'short', summary:'Summary', content:'',
  site_name:null, site_icon:null, date:null, rerank_score:2.8, authority:4 };
test('Unicode bounds and decimal integers', () => {
  for (const s of ['x', '😀'.repeat(128)]) assert.ok(QuerySchema.safeParse(s).success);
  for (const s of ['', '  ', '😀'.repeat(129)]) assert.ok(!QuerySchema.safeParse(s).success);
  for (const n of ['1','50',1,50]) assert.ok(CountSchema.safeParse(n).success);
  for (const n of ['51','1x','1e1','0x10','Infinity','NaN','',' 1','1.0',Infinity,NaN]) assert.ok(!CountSchema.safeParse(n).success);
  assert.ok(!TimeoutSchema.safeParse('2147483648').success);
});
test('IP, domain, real date, credential-free absolute URL', () => {
  for (const s of ['127.0.0.1','::1']) assert.ok(IpSchema.safeParse(s).success);
  assert.ok(!IpSchema.safeParse('1.2.3.999').success);
  for (const s of ['github.com','a-b.example.org']) assert.ok(DomainSchema.safeParse(s).success);
  for (const s of ['https://github.com','foo.com/path','x .com','-x.com']) assert.ok(!DomainSchema.safeParse(s).success);
  for (const s of ['2024','2024-02-29']) assert.ok(DateSchema.safeParse(s).success);
  for (const s of ['2023-02-29','2024-04-31','0000','2024-1-1']) assert.ok(!DateSchema.safeParse(s).success);
  for (const s of ['https://example.com/x','http://[::1]/']) assert.ok(UrlSchema.safeParse(s).success);
  for (const s of ['file:///tmp/a','/x','https://u:p@x.com','https://x.com/\n']) assert.ok(!UrlSchema.safeParse(s).success);
});
test('query preserves native syntax, appends in fixed order and enforces final length', () => {
  const o = SearchOptionsSchema.parse({ site:['a.com','b.com'], excludeSite:['c.com','d.com'], lang:'zh,en',
    after:'2024', before:'2025', exact:['a b','c'], exclude:['x','y z'] });
  assert.equal(buildQuery('native OR "phrase"',o), 'native OR "phrase" site:a.com OR site:b.com -site:c.com -site:d.com lang:zh,en after:2024 before:2025 "a b" "c" -x -"y z"');
  assert.throws(() => buildQuery('x'.repeat(128), o));
  for (const s of ['a"b','a\nb','a\u0000b']) assert.ok(!SearchOptionsSchema.safeParse({exact:[s]}).success);
});
test('upstream validation preserves unknowns and forbids search body exposure', () => {
  assert.ok(SearchResponseSchema.safeParse({results:[]}).success);
  for (const date of [null,'2025-01-01T00:00:00Z','2025-01-01T00:00:00+00:00'])
    assert.ok(SearchResponseSchema.safeParse({results:[{...result,date,authority:-1}],extra:true}).success);
  for (const change of [{content:'secret'},{rerank_score:3.1},{rerank_score:Infinity},{authority:5},{title:undefined},{site_icon:2},{date:'2025-01-01T01:00:00+01:00'}])
    assert.ok(!SearchResponseSchema.safeParse({results:[{...result,...change}]}).success);
  assert.ok(!SearchRequestSchema.safeParse({query:'x',count:1,need_content:true}).success);
});
test('normalization filters inclusively, preserves order, explicitly maps and truncates code points', () => {
  const data = SearchResponseSchema.parse({results:[{...result,authority:-1},result,{...result,title:'second',rerank_score:3}]});
  const o = normalizeSearch('x',data,{minScore:2.8,minAuthority:4});
  assert.equal(o.count,2); assert.deepEqual(o.results.map(r => r.title), ['Title','second']);
  assert.deepEqual(Object.keys(o.results[0]),['title','url','summary','date','rerank_score','authority']);
  assert.deepEqual(normalizeFetch('x',{title:'',content:'a😀b'},2),{url:'x',title:'',content:'a😀',truncated:true});
  assert.equal(normalizeFetch('x',{title:'',content:'😀'},1).truncated,false);
  assert.ok(!SearchOptionsSchema.safeParse({format:'raw',minScore:0}).success);
  assert.ok(!FetchOptionsSchema.safeParse({format:'raw',maxChars:1}).success);
});
