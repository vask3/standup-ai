import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import worker from '../src/index.js';

const palette = ['#0B0F19', '#131A2A', '#3B82F6', '#A3E635', '#F8FAFC', '#94A3B8'];

test('Worker landing page and static entry use the requested dark palette', async () => {
  const response = await worker.fetch(new Request('https://standup.vasko.blog/'), {});
  const workerHtml = await response.text();
  const staticHtml = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');

  for (const color of palette) {
    assert.ok(workerHtml.includes(color), `Worker landing page is missing ${color}`);
    assert.ok(staticHtml.includes(color), `Static landing page is missing ${color}`);
  }
  assert.match(workerHtml, /background: var\(--paper\)/);
  assert.match(workerHtml, /--paper-2: #131A2A/);
  assert.match(workerHtml, /createElement\('details'\)/);
  assert.match(workerHtml, /\(post\.documents \|\| \[\]\)\.forEach\(attachment =>/);
  assert.doesNotMatch(workerHtml, />Team workspace<\/a>/);
});
