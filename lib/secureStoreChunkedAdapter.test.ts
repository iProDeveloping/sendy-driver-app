import { createChunkedAdapter, KVBackend } from './secureStoreChunkedAdapter';

// In-memory backend that enforces the real SecureStore 2048-byte limit so we
// fail loudly if any single write would have triggered the native warning.
function makeBackend() {
  const store = new Map<string, string>();
  let maxBytesWritten = 0;
  const backend: KVBackend = {
    async getItemAsync(key) {
      return store.has(key) ? store.get(key)! : null;
    },
    async setItemAsync(key, value) {
      const bytes = Buffer.byteLength(value, 'utf8');
      maxBytesWritten = Math.max(maxBytesWritten, bytes);
      if (bytes > 2048) {
        throw new Error(`SecureStore write to "${key}" is ${bytes} bytes (> 2048) — would warn/throw`);
      }
      store.set(key, value);
    },
    async deleteItemAsync(key) {
      store.delete(key);
    },
  };
  return { backend, store, getMax: () => maxBytesWritten };
}

let failures = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failures++;
    console.error('  FAIL:', msg);
  } else {
    console.log('  ok:', msg);
  }
}

async function run() {
  const KEY = 'sb-abcdefgh-auth-token';

  // A realistic oversized session: two JWTs + a user object ~ several KB.
  const fakeJwt = 'a'.repeat(900);
  const session = JSON.stringify({
    access_token: fakeJwt,
    refresh_token: 'r'.repeat(400),
    expires_at: 1893456000,
    token_type: 'bearer',
    user: { id: 'uuid-1234', email: 'driver@example.com', metadata: 'm'.repeat(2000) },
  });
  console.log(`\nSession size: ${Buffer.byteLength(session, 'utf8')} bytes (limit is 2048)\n`);

  const { backend, store, getMax } = makeBackend();
  const adapter = createChunkedAdapter(backend);

  console.log('Test 1: oversized session round-trips without any oversized write');
  await adapter.setItem(KEY, session);
  assert(getMax() <= 2048, `largest single write was ${getMax()} bytes (<= 2048)`);
  const read = await adapter.getItem(KEY);
  assert(read === session, 'value read back is byte-for-byte identical');

  console.log('Test 2: shrinking session leaves no orphan chunks');
  const small = JSON.stringify({ access_token: 'short', refresh_token: 'short' });
  await adapter.setItem(KEY, small);
  assert((await adapter.getItem(KEY)) === small, 'small value reads back correctly');
  const leftover = [...store.keys()].filter((k) => /\.\d+$/.test(k) && parseInt(k.split('.').pop()!, 10) >= 1);
  assert(leftover.length === 0, `no orphan chunks remain (found ${leftover.length})`);

  console.log('Test 3: removeItem clears everything');
  await adapter.removeItem(KEY);
  assert((await adapter.getItem(KEY)) === null, 'getItem returns null after removeItem');
  assert(store.size === 0, `backend is empty after removeItem (size=${store.size})`);

  console.log('Test 4: missing key returns null');
  assert((await adapter.getItem('never-set')) === null, 'unknown key -> null');

  console.log(`\n${failures === 0 ? 'ALL PASSED' : failures + ' FAILED'}`);
  process.exit(failures === 0 ? 0 : 1);
}

run();
