import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listele } from '../araclar/dosyalar.mjs';
test('çevrimdışı dosya listesi güncel', () => assert.deepEqual(JSON.parse(readFileSync(new URL('../dosyalar.json', import.meta.url))), listele(), 'npm run dosyalar çalıştır'));
