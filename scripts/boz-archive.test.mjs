import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { seal, unseal } from "./boz-archive.mjs";
import { convert, stagingUri } from "./boz-mongo.mjs";

test("portable archive rejects damage and wrong passphrase", () => {
  const previous = process.env.BOZ_BACKUP_PASSPHRASE;
  try {
    process.env.BOZ_BACKUP_PASSPHRASE = randomBytes(32).toString("hex");
    const data = { unicode: "উৎসব", records: [false, null, 0] };
    const encoded = seal(data, true);
    assert.deepEqual(unseal(encoded), data);
    const corrupt = Buffer.from(encoded);
    corrupt[corrupt.length - 20] ^= 1;
    assert.throws(() => unseal(corrupt));
    process.env.BOZ_BACKUP_PASSPHRASE = randomBytes(32).toString("hex");
    assert.throws(() => unseal(encoded));
  } finally {
    if (previous == null) delete process.env.BOZ_BACKUP_PASSPHRASE;
    else process.env.BOZ_BACKUP_PASSPHRASE = previous;
  }
});

test("preserve SQL types and reject silent precision loss", () => {
  assert.equal(convert("numeric", "9007199254740993.00").toString(), "9007199254740993.00");
  assert.deepEqual(convert("_text", '{"a,b",NULL,"NULL"}'), ["a,b", null, "NULL"]);
  assert.equal(convert("timestamp", "2026-01-01 00:00:00.001").toISOString(), "2026-01-01T00:00:00.001Z");
  assert.equal(convert("bytea", "\\x00ff").buffer.toString("hex"), "00ff");
  assert.equal(convert("bool", "false"), false);
  assert.equal(convert("text", null), null);
  assert.throws(() => convert("timestamp","2026-01-01 00:00:00.000001"));
  assert.throws(() => convert("jsonb", '{"id":9007199254740993}'));
  assert.throws(() => convert("unknown", "1"));
});

test("staging never accepts a supplied target database or TLS override", () => {
  const uri = "mongodb+srv://stage:test@example.invalid/";
  assert.equal(stagingUri(uri), uri);
  for (const value of [uri + "main", uri + "?tls=false", undefined, "mongodb://localhost"])
    assert.throws(() => stagingUri(value));
});
