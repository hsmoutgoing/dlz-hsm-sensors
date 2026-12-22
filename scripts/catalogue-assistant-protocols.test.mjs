import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { createJiti } from 'jiti';

const jiti = createJiti(import.meta.url, { alias: { 'server-only': fileURLToPath(import.meta.resolve('server-only')) } });
const { requestAssistant, requestCmsAssistant, testAssistantProvider } = await jiti.import('../src/lib/catalogue/assistant-provider.ts');
const { assistantContext, assistantResult, numberedValueResult } = await jiti.import('../src/lib/catalogue/assistant-patch.ts');
const signal = new AbortController().signal;
const key = 'fixture-no-network';
const patch = { reply: '已核对', operations: [{ op: 'field', field: 'summary', text: '测试简介' }], sources: [], mainImage: null };
const file = { name: '规格.pdf', contentType: 'application/pdf', bytes: Buffer.from('%PDF-1.7') };
const image = { name: '主图.png', contentType: 'image/png', bytes: Buffer.from([137, 80, 78, 71]) };
const input = { mode: 'edit', target: { model: 'HWS10', category: 'level' }, content: { name: 'HWS10', summary: '草稿', image: '/private', imageAlt: '安装图', specs: [] }, text: '核对资料', history: [], useImage: false, files: [file, image] };
const chat = (content, finish_reason = 'stop') => ({ choices: [{ finish_reason, message: { content } }] });
const responses = (text, status = 'completed') => ({ status, output: [{ type: 'message', status: 'completed', content: [{ type: 'output_text', text }] }] });

test('numbered parameter references follow editor order across groups', () => {
  const content = { ...input.content, specs: [
    { title: '测量', rows: [{ label: '测量范围', value: '2' }] },
    { title: '输出', rows: [{ label: '触点数', value: '1' }, { label: '额定功率', value: '10 W' }] },
  ] };
  assert.deepEqual(assistantContext(content).specs.map(group => group.rows.map(row => row.number)), [[1], [2, 3]]);
  assert.deepEqual(numberedValueResult(content, '请将参数 2 的数值改为 3。').operations,
    [{ op: 'row', group: 1, row: 0, field: 'value', text: '3' }]);
  assert.deepEqual(numberedValueResult(content, '把参数3的数值修改成3').operations, []);
  assert.match(numberedValueResult(content, '把参数4的数值修改成3').reply, /没有参数 4/);
  assert.equal(numberedValueResult(content, '把参数1的数值修改成3，并发布'), undefined);
});

for (const [protocol, suffix, wrap] of [
  ['openai-responses', '/responses', responses], ['openai-chat', '/chat/completions', chat],
]) {
  test(`${protocol}: probe sends only synthetic text, then mixed requests encode PDF and images`, async () => {
    const connection = { protocol, baseUrl: 'https://gateway.example.org/v1', model: 'deepseek-fixture', apiKey: key };
    let calls = 0;
    const transport = async (url, init) => {
      calls++;
      assert.equal(String(url), connection.baseUrl + suffix);
      assert.equal(init.redirect, 'error');
      assert.equal(new Headers(init.headers).get('authorization'), `Bearer ${key}`);
      assert.equal(new Headers(init.headers).get('openai-organization'), null);
      const body = JSON.parse(init.body);
      assert.equal(body.model, connection.model);
      const isResponses = protocol === 'openai-responses';
      const content = isResponses ? body.input[0].content : body.messages[1].content;
      assert.equal((isResponses ? body.text.format : body.response_format).type, 'json_object');
      if (isResponses) assert.equal(body.store, false);
      if (calls === 1) {
        assert.match(JSON.stringify(content), /Connection test/);
        assert.doesNotMatch(init.body, /HWS10|base64/);
        return Response.json(wrap('{"ok":true}'));
      }
      assert.match(content[0].text, /核对资料/);
      assert.doesNotMatch(content[0].text, /\/private/);
      if (isResponses) {
        assert.equal(content[2].type, 'input_file');
        assert.match(content[2].file_data, /^data:application\/pdf;base64,/);
        assert.equal(content[4].type, 'input_image');
        assert.match(content[4].image_url, /^data:image\/png;base64,/);
      } else {
        assert.equal(body.max_tokens, 6144);
        assert.equal(content[2].type, 'file');
        assert.match(content[2].file.file_data, /^data:application\/pdf;base64,/);
        assert.equal(content[4].type, 'image_url');
        assert.match(content[4].image_url.url, /^data:image\/png;base64,/);
      }
      return Response.json(wrap(JSON.stringify(patch)));
    };
    await testAssistantProvider(connection, signal, transport);
    assert.deepEqual(assistantResult.parse(await requestAssistant(connection, input, signal, transport)), patch);
    assert.equal(calls, 2);
  });

  test(`${protocol}: rejected attachments, incomplete and empty responses fail without retrying`, async () => {
    const connection = { protocol, baseUrl: 'https://gateway.example.org/v1', model: 'deepseek-fixture', apiKey: key };
    let calls = 0;
    for (const response of [
      Response.json({ error: { message: 'File format not supported' } }, { status: 400 }),
      Response.json(wrap(JSON.stringify(patch), 'length')),
      Response.json(wrap('   ')),
      Response.json(wrap('not-json')),
    ]) {
      await assert.rejects(requestAssistant(connection, input, signal, async () => { calls++; return response; }));
    }
    assert.equal(calls, 4);
  });

  test(protocol + ': CMS suggestions send only requested copy and accept no action fields', async () => {
    const connection = { protocol, baseUrl: 'https://gateway.example.org/v1', model: 'cms-fixture', apiKey: key };
    const document = { text: '缩短标题', fields: [{ path: 'hero.headline', sourceText: 'Synthetic test headline' }] };
    const proposal = { reply: '已提出建议', edits: [{ field: 0, text: 'Short title' }] };
    assert.deepEqual(await requestCmsAssistant(connection, document, signal, async (url, request) => {
      assert.equal(String(url), connection.baseUrl + suffix);
      const body = JSON.parse(request.body);
      const text = protocol === 'openai-responses' ? body.input[0].content[0].text : body.messages[1].content;
      assert.deepEqual(JSON.parse(text), { currentUserRequest: document.text, fields: [{ index: 0, ...document.fields[0] }] });
      return Response.json(wrap(JSON.stringify(proposal)));
    }), proposal);
    await assert.rejects(requestCmsAssistant(connection, document, signal, async () => Response.json(wrap(JSON.stringify({ ...proposal, action: 'publish' })))));
  });
}

test('Claude still uses the Messages endpoint and parses a streamed probe', async () => {
  await testAssistantProvider({ protocol: 'anthropic-messages', baseUrl: 'https://api.anthropic.com', model: 'claude-opus-5-5', apiKey: key }, signal,
    async (url, init) => {
      assert.equal(String(url), 'https://api.anthropic.com/v1/messages');
      assert.equal(init.redirect, 'error');
      assert.equal(JSON.parse(init.body).output_config.format.type, 'json_schema');
      const events = [
        { type: 'message_start', message: { id: 'msg_fixture', type: 'message', role: 'assistant', content: [], usage: {} } },
        { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
        { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: '{"ok":true}' } },
        { type: 'content_block_stop', index: 0 },
        { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 5 } },
        { type: 'message_stop' },
      ];
      return new Response(events.map(event => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join(''), { headers: { 'Content-Type': 'text/event-stream' } });
    });
});
