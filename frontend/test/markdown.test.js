import test from 'node:test';
import assert from 'node:assert/strict';
import { toMarkdown, markdownFileName } from '../src/markdown.js';

test('exports supported rich text and lists without losing structure', () => {
  const document = { type: 'doc', content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Plan' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Important', marks: [{ type: 'bold' }] }, { type: 'text', text: ' and ' }, { type: 'text', text: 'underlined', marks: [{ type: 'underline' }] }] },
    { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'First task' }] }] }] },
  ] };
  assert.equal(toMarkdown(document), '## Plan\n\n**Important** and <u>underlined</u>\n\n- First task\n');
  assert.equal(markdownFileName('Notes: Q1/2026'), 'Notes- Q1-2026.md');
});
