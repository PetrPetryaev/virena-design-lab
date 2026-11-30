import assert from 'node:assert/strict';
import {shareLink} from '../src/ds/linkActions.js';

const data = {title:'Шоу-рум', text:'Адрес', url:'https://example.com/point'};
assert.equal(await shareLink(data, {share: async payload => assert.deepEqual(payload, data)}), 'shared');
assert.equal(await shareLink(data, {clipboard:{writeText: async url => assert.equal(url, data.url)}}), 'copied');
assert.equal(await shareLink(data, {share: async () => {throw new DOMException('', 'AbortError');}}), 'cancelled');
await assert.rejects(shareLink(data, {clipboard:{writeText: async () => {throw new Error('clipboard denied');}}}), /clipboard denied/);
await assert.rejects(shareLink(data, {share: async () => {throw new Error('share denied');}}), /share denied/);
