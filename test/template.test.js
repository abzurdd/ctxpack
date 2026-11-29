const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { pack } = require('../lib');

test('substitutes Markdown parts once and preserves filtered files', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ctxpack-template-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'note.txt'), 'The source includes {{total_tokens}} literally.');
  fs.writeFileSync(path.join(root, '.env'), 'DISPLAY_FIXTURE=keep-out');
  const template = 'Tree:\n{{directory_tree}}Files:\n{{files}}Tokens: {{total_tokens}}';
  const result = pack(root, { template });
  assert.match(result.content, /^Tree:/);
  assert.match(result.content, /└── note\.txt/);
  assert.match(result.content, /source includes \{\{total_tokens\}\} literally/);
  assert.match(result.content, /Tokens: \d+$/);
  assert.doesNotMatch(result.content, /DISPLAY_FIXTURE/);

  const templatePath = path.join(root, 'prompt.hbs');
  fs.writeFileSync(templatePath, template);
  const cli = path.resolve(__dirname, '../bin/ctxpack.js');
  const output = execFileSync(process.execPath, [cli, root, '--template', templatePath], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']
  });
  assert.equal(output, result.content);
  assert.throws(() => pack(root, { template, format: 'json' }), /Markdown/);
});
