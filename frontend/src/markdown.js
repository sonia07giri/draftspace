function escapeText(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/([\\*_\[\]`])/g, '\\$1');
}

function inline(node) {
  if (node.type === 'hardBreak') return '  \n';
  if (node.type !== 'text') return (node.content || []).map(inline).join('');
  let text = escapeText(node.text || '');
  for (const mark of node.marks || []) {
    if (mark.type === 'bold') text = `**${text}**`;
    if (mark.type === 'italic') text = `*${text}*`;
    if (mark.type === 'underline') text = `<u>${text}</u>`;
    if (mark.type === 'strike') text = `~~${text}~~`;
    if (mark.type === 'code') text = `\`${node.text?.replace(/`/g, '\\`') || ''}\``;
  }
  return text;
}

function block(node, indent = '') {
  const children = node.content || [];
  if (node.type === 'paragraph') return children.map(inline).join('');
  if (node.type === 'heading') return `${'#'.repeat(Math.max(1, Math.min(6, node.attrs?.level || 1)))} ${children.map(inline).join('')}`;
  if (node.type === 'bulletList' || node.type === 'orderedList') {
    return children.map((item, index) => {
      const marker = node.type === 'bulletList' ? '- ' : `${(node.attrs?.start || 1) + index}. `;
      const [first, ...rest] = item.content || [];
      const firstLine = first ? block(first) : '';
      const nested = rest.map(child => block(child, `${indent}  `)).filter(Boolean).join('\n');
      return `${indent}${marker}${firstLine}${nested ? `\n${nested}` : ''}`;
    }).join('\n');
  }
  if (node.type === 'blockquote') return children.map(block).join('\n').split('\n').map(line => `> ${line}`).join('\n');
  if (node.type === 'codeBlock') return `\`\`\`${node.attrs?.language || ''}\n${children.map(child => child.text || '').join('')}\n\`\`\``;
  if (node.type === 'horizontalRule') return '---';
  return children.map(child => block(child, indent)).filter(Boolean).join('\n\n');
}

export function toMarkdown(document) {
  return `${(document.content || []).map(node => block(node)).join('\n\n').trimEnd()}\n`;
}

export function markdownFileName(title) {
  const name = title.trim().replace(/[\\/:*?"<>|]/g, '-').slice(0, 80) || 'document';
  return `${name}.md`;
}
