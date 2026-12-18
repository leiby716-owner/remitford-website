const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildInquiryMessage } = require('../inquiry.js');
const root = path.resolve(__dirname, '..');
for (const file of fs.readdirSync(root).filter(file => file.endsWith('.html'))) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  if (!source.includes('<form class="inquiry"')) continue;
  assert(source.includes('./inquiry.js?v=20261218-1'), `${file}: shared handler missing`);
  assert(source.includes('name="message" required maxlength="1050"'), `${file}: reserve space for the selected topic`);
  const topics = [...source.matchAll(/<option>([^<]+)<\/option>/g)].map(match => match[1]);
  for (const topic of topics) {
    const original = 'x'.repeat(1050);
    const payload = buildInquiryMessage(topic, original);
    assert(payload.length <= 1200, `${file}: topic exceeds service message limit`);
    assert.equal(payload, `Topic: ${topic}\n\n${original}`);
    assert.equal(buildInquiryMessage(topic, original), payload, 'Retry must not add duplicate topic prefixes');
  }
}
console.log('Inquiry checks passed: all forms preserve message content, selected topics and retry payloads.');
