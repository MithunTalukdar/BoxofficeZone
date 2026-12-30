import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { schemaSQL } from "./boz-schema.mjs";
import assert from "node:assert/strict";

async function snapshot(db) {
  const out = {};
  for (const [name, sql] of Object.entries({
    columns: "SELECT table_name || '.' || column_name AS key, udt_name, is_nullable, column_default FROM information_schema.columns WHERE table_schema='public'",
    constraints: "SELECT conrelid::regclass::text || '.' || conname AS key, pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype IN ('p','f','u','c')",
    indexes: "SELECT tablename || '.' || indexname AS key, indexdef FROM pg_indexes WHERE schemaname='public'",
    enums: "SELECT typname || '.' || enumlabel AS key, enumsortorder FROM pg_enum JOIN pg_type ON enumtypid=pg_type.oid WHERE typnamespace='public'::regnamespace",
  })) {
    const { rows } = await db.query(sql + " ORDER BY 1");
    out[name] = Object.fromEntries(rows.map(({ key, ...fields }) => [key, fields]));
  }
  return out;
}

async function inspect(scripts) {
  const db = new PGlite();
  try {
    for (const [name, sql] of scripts) {
      const repair = name === "20261224000500_restore_schema_objects";
      if (repair) {
        await db.exec(`
          INSERT INTO "user" (id,name,email,"emailVerified","createdAt","updatedAt")
          VALUES ('fixture','Test','migration@example.invalid',false,now(),now());
          INSERT INTO festival (id,slug,name,"organizerId","updatedAt")
          VALUES ('event','event','Test','fixture',now());
        `);
      }
      try { await db.exec(sql); } catch (e) { throw Error(name + " SQL error " + e.code + " at " + e.position); }
      if (repair) {
        const row = (await db.query('SELECT * FROM festival WHERE id=\'event\'')).rows[0];
        assert.equal(row.emailVisibility, "private");
        assert.equal(row.phoneVisibility, "private");
        assert.equal(row.organizerId, "fixture");
        await db.exec(`UPDATE festival SET "emailVisibility"='public' WHERE id='event'`);
        await db.exec(sql);
        assert.equal((await db.query('SELECT * FROM festival')).rows[0].emailVisibility, "public");
        console.log("PASS old row retained and repair replay preserves explicit visibility");
      }
    }
    return await snapshot(db);
  } finally { await db.close(); }
}
const expected = await inspect([["datamodel", await schemaSQL()]]);
const migrations = readdirSync("prisma/migrations", { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort()
  .map(name => [name, readFileSync("prisma/migrations/" + name + "/migration.sql", "utf8")]);
const actual = await inspect(migrations);
const changes = [];
for (const [kind, definitions] of Object.entries(expected)) {
  const existing = actual[kind];
  for (const key of new Set([...Object.keys(definitions), ...Object.keys(existing)])) {
    if (JSON.stringify(existing[key]) !== JSON.stringify(definitions[key]))
      changes.push({ kind, key, old: existing[key], expected: definitions[key] });
  }
}
console.log(migrations.length, "migrations", changes.length, "differences");
if (process.argv.includes("--report")) writeFileSync("var/boz-drift.json", JSON.stringify(changes, null, 2));
// Stronger NOT NULL array constraints, legacy media fields and legacy indexes
// are retained deliberately. Fail if any definition changes or a new gap appears.
const retained = JSON.parse(readFileSync("scripts/boz-retained-schema.json", "utf8"));
assert.deepEqual(JSON.parse(JSON.stringify(changes)), retained);
console.log("PASS migration parity with documented legacy differences");
