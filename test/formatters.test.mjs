import test from 'node:test';
import assert from 'node:assert/strict';
import { searchMarkdown, fetchMarkdown, yamlScalar } from '../.test-build/formatters/markdown.js';
import { json } from '../.test-build/formatters/json.js';
test('search Markdown snapshot, safe headings and unknowns',()=>{
  assert.equal(searchMarkdown({query:'Node',count:1,results:[{title:'Doc',url:'https://example.com',summary:'Example summary.',date:null,rerank_score:2.8,authority:-1}]}),
    '# Search Results: Node\n\n1 result\n\n## 1. Doc\n\n- URL: https://example.com\n- Date: Unknown\n- Score: 2.8/3\n- Authority: Unknown\n\nExample summary.\n');
  assert.equal(searchMarkdown({query:'x',count:0,results:[]}),'# Search Results: x\n\n0 results\n');
  const malicious=searchMarkdown({query:'x\n# injected',count:1,results:[{title:'[x](javascript:x) <script>',url:'x\n## heading',summary:'',date:null,rerank_score:0,authority:0}]});
  assert.ok(!malicious.includes('<script>'));assert.ok(!malicious.includes('\n# injected'));
  assert.ok(malicious.includes('\\[x\\](javascript:x) &lt;script&gt;'));
});
test('Search preserves upstream Markdown, entities, code and literal backslashes',()=>{
  const url='https://www.alfredapp.com/help/why-choose-alfred/#1';
  const summary='# Why Choose Alfred?\n\nAn award-winning app.\n- Search your Mac\n## Snippets &amp; Text Expansion\n**Bold** and [link](https://example.com).\n```text\nC:\\Users\\name\n\\# literal heading\n```\n😀';
  const data={query:'Alfred + Node.js!',count:1,results:[{title:'Why Choose Alfred?',url,summary,date:null,rerank_score:1.7,authority:3}]};
  const out=searchMarkdown(data);
  assert.ok(out.startsWith('# Search Results: Alfred + Node.js!\n'));
  assert.ok(out.includes('- URL: '+url+'\n'));
  assert.ok(out.endsWith(summary+'\n'));
  assert.equal(data.results[0].summary,summary);
});
test('Fetch frontmatter serialization and body preservation',()=>{
  const title='"quote"\n---\u0000\u0085\u2028\u2029😀';
  const body='# Original\r\n\ntext <raw> 😀';
  const out=fetchMarkdown({url:'https://x.com',title,content:body,truncated:false});
  assert.equal(JSON.parse(yamlScalar(title)),title);
  assert.ok(!yamlScalar(title).includes('\u2028'));
  assert.equal(out,'---\ntitle: '+yamlScalar(title)+'\nurl: "https://x.com"\ntruncated: false\n---\n\n'+body+'\n');
  assert.ok(fetchMarkdown({url:'u',title:'',content:'body\n',truncated:false}).endsWith('body\n'));
});
test('JSON is one document, two-space indentation, newline',()=>{
  assert.equal(json({url:'x',title:'',content:'😀',truncated:false}),'{\n  "url": "x",\n  "title": "",\n  "content": "😀",\n  "truncated": false\n}\n');
});
