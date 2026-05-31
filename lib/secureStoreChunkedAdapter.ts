// expo-secure-store caps a single stored value at 2048 bytes. The Supabase
// session blob (access JWT + refresh token + user object) routinely exceeds
// that, which triggers a warning today and will throw in a future SDK.
//
// This adapter transparently splits large values across `${key}.0`, `${key}.1`,
// ... and stores the chunk count at `${key}` itself. It is backend-agnostic so
// the same logic can be unit-tested against an in-memory store. CHUNK_SIZE is in
// characters, kept well under 2048 to leave headroom for multi-byte UTF-8 in
// user metadata.

export interface KVBackend {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export function createChunkedAdapter(backend: KVBackend, chunkSize = 1800): StorageAdapter {
  async function removeChunked(key: string): Promise<void> {
    const meta = await backend.getItemAsync(key);
    if (meta != null) {
      const count = parseInt(meta, 10);
      if (!Number.isNaN(count)) {
        for (let i = 0; i < count; i++) {
          await backend.deleteItemAsync(`${key}.${i}`);
        }
      }
    }
    await backend.deleteItemAsync(key);
  }

  return {
    getItem: async (key: string): Promise<string | null> => {
      const meta = await backend.getItemAsync(key);
      if (meta == null) return null;
      const count = parseInt(meta, 10);
      // Not a chunk count -> legacy value stored directly under the key.
      if (Number.isNaN(count)) return meta;
      let value = '';
      for (let i = 0; i < count; i++) {
        const part = await backend.getItemAsync(`${key}.${i}`);
        if (part == null) return null; // missing chunk -> treat as no session
        value += part;
      }
      return value;
    },
    setItem: async (key: string, value: string): Promise<void> => {
      // Clear any previous chunks (count may shrink between sessions).
      await removeChunked(key);
      const count = Math.ceil(value.length / chunkSize);
      for (let i = 0; i < count; i++) {
        await backend.setItemAsync(`${key}.${i}`, value.slice(i * chunkSize, (i + 1) * chunkSize));
      }
      await backend.setItemAsync(key, String(count));
    },
    removeItem: (key: string) => removeChunked(key),
  };
}
