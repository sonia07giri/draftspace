export async function api(userId, path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { 'x-demo-user': userId, ...(options.body ? { 'content-type': 'application/json' } : {}), ...options.headers },
  });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try { message = (await response.json()).error || message; } catch { /* no JSON response */ }
    throw new Error(message);
  }
  return response.status === 204 ? null : response.json();
}

export const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };

export function importText(name, text) {
  const markdown = name.toLowerCase().endsWith('.md');
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const nodes = [];
  let list = [];
  const flush = () => { if (list.length) { nodes.push({ type: 'bulletList', content: list }); list = []; } };
  for (const line of lines) {
    if (markdown && /^\s*[-*] /.test(line)) {
      list.push({ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: line.replace(/^\s*[-*] /, '') }] }] });
      continue;
    }
    flush();
    if (markdown && /^#{1,3} /.test(line)) {
      const level = line.match(/^#+/)[0].length;
      nodes.push({ type: 'heading', attrs: { level }, content: [{ type: 'text', text: line.slice(level + 1) }] });
    } else {
      nodes.push({ type: 'paragraph', ...(line ? { content: [{ type: 'text', text: line }] } : {}) });
    }
  }
  flush();
  return { type: 'doc', content: nodes.length ? nodes : [{ type: 'paragraph' }] };
}
