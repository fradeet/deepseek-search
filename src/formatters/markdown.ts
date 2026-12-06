import type { SearchOutput, FetchOutput } from '../schemas/output.js';
export function escapeMarkdown(value: string) {
  return value.replace(/[\r\n\u0085\u2028\u2029]/gu, ' ').replace(/[\u0000-\u001f\u007f-\u009f]/gu, '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/([\\`*_{}\[\]()#+\-.!|])/g,'\\$1');
}
export function searchMarkdown(data: SearchOutput) {
  const parts = [`# Search Results: ${escapeMarkdown(data.query)}`, `${data.count} ${data.count === 1 ? 'result' : 'results'}`];
  for (const [i,r] of data.results.entries()) parts.push(`## ${i+1}. ${escapeMarkdown(r.title)}`,
    `- URL: ${escapeMarkdown(r.url)}\n- Date: ${r.date ?? 'Unknown'}\n- Score: ${r.rerank_score}/3\n- Authority: ${r.authority === -1 ? 'Unknown' : `${r.authority}/4`}`,
    // Escape external summary text, retaining paragraph boundaries and words.
    r.summary.split(/\r?\n/).map(escapeMarkdown).join('\n'));
  return parts.join('\n\n') + '\n';
}
export function yamlScalar(s: string) {
  return JSON.stringify(s).replace(/\u0085/g,'\\u0085').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
}
export function fetchMarkdown(data: FetchOutput) {
  const text = `---\ntitle: ${yamlScalar(data.title)}\nurl: ${yamlScalar(data.url)}\ntruncated: ${data.truncated}\n---\n\n${data.content}`;
  return text.endsWith('\n') ? text : text + '\n';
}
export function reportMarkdown(title: string, data: object) {
  return `# ${title}\n\n` + Object.entries(data).map(([k,v]) => `- ${k}: ${escapeMarkdown(String(v))}`).join('\n') + '\n';
}
