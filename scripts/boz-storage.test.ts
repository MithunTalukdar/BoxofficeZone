import { test } from "node:test";
import assert from "node:assert/strict";
import { readProjectImage, removeProjectImage, writeProjectImage } from "../src/lib/server/project-storage";
import { projectImageId, projectMediaLink } from "../src/lib/project-media-link";

test("private image paths stay on the app origin", () => {
  const path = "/api/v1/project-images/storage-12345678-1234-1234-1234-123456789012.webp";
  assert.equal(projectMediaLink(path)?.kind, "image");
  assert.ok(projectImageId(path + "?until=1234567890&sig=" + "a".repeat(64)));
  for (const invalid of [path + "/../file", path + "?raw=1", "https://example.invalid" + path, "/" + path])
    assert.equal(projectImageId(invalid), undefined);
});

test("new local files remain private, incomplete or unsafe remote settings stop writes", async () => {
  const keys = ["BUNNY_STORAGE_ZONE", "BUNNY_STORAGE_HOST", "BUNNY_STORAGE_ACCESS_KEY"];
  const saved = keys.map(k => process.env[k]);
  const originalFetch = globalThis.fetch;
  let requests = 0;
  globalThis.fetch = async () => { requests++; return new Response(null, { status: 503 }); };
  const bytes = Buffer.from("fixture");
  try {
    for (const k of keys) delete process.env[k];
    const id = await writeProjectImage(bytes);
    try {
      assert.match(id, /^local-/);
      assert.deepEqual(await readProjectImage(id), bytes);
    } finally { await removeProjectImage(id); }
    await assert.rejects(readProjectImage(id));
    await assert.rejects(readProjectImage("../../outside"));
    process.env.BUNNY_STORAGE_ZONE = "fixture";
    await assert.rejects(writeProjectImage(bytes));
    process.env.BUNNY_STORAGE_HOST = "storage.bunnycdn.com.example.invalid";
    process.env.BUNNY_STORAGE_ACCESS_KEY = "test";
    await assert.rejects(writeProjectImage(bytes));
    assert.equal(requests, 0);
    process.env.BUNNY_STORAGE_HOST = "storage.bunnycdn.com";
    await assert.rejects(writeProjectImage(bytes));
    assert.equal(requests, 1);
  } finally {
    globalThis.fetch = originalFetch;
    keys.forEach((k,i) => { if (saved[i] === undefined) delete process.env[k]; else process.env[k] = saved[i]; });
  }
});
