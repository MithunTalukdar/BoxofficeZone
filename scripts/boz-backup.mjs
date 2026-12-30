// Only the workstation's UI preview is a valid source. No restore into a live database.
import { existsSync, readdirSync, readFileSync, lstatSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import tar from "tar-stream";
import { schemaSQL } from "./boz-schema.mjs";
import { loadArchive, saveArchive } from "./boz-archive.mjs";

const ident = name => '"' + name.replaceAll('"', '""') + '"';
const literal = value => "'" + value.replaceAll("'", "''") + "'";

export function tree(root, includeDirs = false) {
  const files = [];
  if (!existsSync(root)) return files;
  function visit(folder) {
    for (const name of readdirSync(join(root, folder))) {
      const relative = join(folder, name);
      const path = join(root, relative);
      const stat = lstatSync(path);
      if (stat.isSymbolicLink()) throw Error("Unexpected symlink");
      if (stat.isDirectory()) {
        if (includeDirs) files.push({ path: relative.replaceAll("\\", "/"), directory: true });
        visit(relative);
      }
      else if (stat.isFile()) files.push({ path: relative.replaceAll("\\", "/"), base64: readFileSync(path).toString("base64") });
    }
  }
  visit("");
  return files;
}

async function catalog(client) {
  const { rows } = await client.query(
    "SELECT c.table_name AS name, c.column_name AS field, c.udt_name AS type FROM information_schema.columns c " +
    "JOIN information_schema.tables t USING (table_schema,table_name,table_catalog) " +
    "WHERE c.table_schema='public' AND t.table_type='BASE TABLE' ORDER BY 1, c.ordinal_position");
  const indexes = (await client.query(
    "SELECT t.relname AS name, i.indisprimary AS pk, i.indisunique AS uniq, " +
    "array_agg(a.attname::text ORDER BY k.pos) AS keys FROM pg_index i JOIN pg_class t ON i.indrelid=t.oid " +
    "CROSS JOIN LATERAL unnest(i.indkey) WITH ORDINALITY AS k(num,pos) " +
    "JOIN pg_attribute a ON a.attrelid=t.oid AND a.attnum=k.num " +
    "WHERE t.relnamespace='public'::regnamespace AND i.indpred IS NULL AND i.indexprs IS NULL " +
    "GROUP BY t.relname,i.indexrelid,i.indisprimary,i.indisunique ORDER BY 1,2 DESC")).rows;
  const tables = [...new Set(rows.map(r => r.name))].map(name => {
    const keys = indexes.filter(i => i.name === name);
    const pk = keys.find(k => k.pk)?.keys;
    if (!pk?.length) throw Error("Missing primary key");
    return { name, pk, fields: rows.filter(r => r.name === name).map(({ field, type }) => ({ field, type })),
      indexes: keys.map(({ keys, uniq }) => ({ keys, uniq })) };
  });
  const sequences = (await client.query("SELECT sequence_name AS name FROM information_schema.sequences WHERE sequence_schema='public' ORDER BY 1")).rows;
  return { tables, sequences };
}

// Read only the isolated in-memory copy. Keep queries small for WASM.
async function capture(client, tables, sequences) {
  const selects = tables.map(({ name, fields, pk }) =>
    "SELECT " + literal(name) + " AS name, COALESCE(json_agg(ARRAY[" +
    fields.map(f => ident(f.field) + "::text").join(",") + "] ORDER BY " + pk.map(ident).join(",") +
    "), '[]'::json)::text AS payload FROM public." + ident(name));
  for (const { name } of sequences) selects.push("SELECT " + literal(name) +
    " AS name, json_build_array(last_value::text, is_called)::text AS payload FROM public." + ident(name));
  const data = new Map();
  for (const sql of selects) {
    const { rows: [row] } = await client.query(sql);
    data.set(row.name, JSON.parse(row.payload));
  }
  return {
    tables: tables.map(t => ({ ...t, rows: data.get(t.name) })),
    sequences: sequences.map(t => ({ ...t, state: data.get(t.name) })),
  };
}

export async function snapshot(db, schema) {
  const { tables, sequences } = await catalog(db);
  const data = await capture(db, tables, sequences);
  return { kind: "preview", format: 1, at: new Date().toISOString(), schema, ...data };
}

export async function clonePhysical(files) {
  const pack = tar.pack();
  const chunks = [];
  const drain = (async () => { for await (const chunk of pack) chunks.push(chunk); })();
  for (const file of files) {
    if (file.path === "postmaster.pid") continue;
    if (!file.path || file.path.startsWith("/") || file.path.includes("..") || file.path.includes("\\")) throw Error("Invalid path");
    const data = file.directory ? Buffer.alloc(0) : Buffer.from(file.base64, "base64");
    await new Promise((ok, fail) => pack.entry({ name: "/" + file.path, type: file.directory ? "directory" : "file" },
      data, error => error ? fail(error) : ok()));
  }
  pack.finalize();
  await drain;
  return PGlite.create({ loadDataDir: new Blob(chunks) });
}

async function readPreview(old = false) {
  const root = old ? "var/ui-postgres-hub-backup" : "var/ui-postgres";
  const files = tree(root, true);
  if (!files.some(f => f.path === "PG_VERSION") || JSON.stringify(files) !== JSON.stringify(tree(root, true))) {
    throw Error("Missing or changing preview");
  }
  const client = await clonePhysical(files);
  try {
    if (old) {
      const { upgradePreview } = await import("./preview-schema.mjs");
      await upgradePreview(client);
    }
    return { ...await snapshot(client, await schemaSQL()), source: old ? "legacy" : "current", uploads: old ? [] : tree("public/uploads"),
      privateImages: old ? [] : tree("var/private-projects") };
  } finally { await client.close(); }
}

export async function verifySql(archive) {
  if (archive.kind !== "preview" || archive.format !== 1 || !archive.tables.length) throw Error("Wrong archive");
  const db = await PGlite.create();
  try {
    const foreignKeys = [];
    const ddl = archive.schema.replace(/^ALTER TABLE .* FOREIGN KEY .*;$/gm, line => { foreignKeys.push(line); return ""; });
    await db.exec(ddl);
    const expected = await catalog(db);
    if (expected.tables.length !== archive.tables.length) throw Error("Table count mismatch");
    for (const { name, fields, rows } of archive.tables) {
      const target = expected.tables.find(t => t.name === name);
      if (!target || target.fields.length !== fields.length ||
          fields.some(f => !target.fields.some(x => x.field === f.field && x.type === f.type))) throw Error("Schema mismatch");
      const insert = "INSERT INTO public." + ident(name) + " (" + fields.map(f => ident(f.field)).join(",") + ") VALUES (" +
        fields.map((f, i) => "$" + (i + 1) + "::text::" + ident(f.type)).join(",") + ")";
      for (const row of rows) await db.query(insert, row);
    }
    if (foreignKeys.length) await db.exec(foreignKeys.join("\n"));
    for (const { name, state } of archive.sequences) {
      await db.query("SELECT setval($1::regclass,$2::bigint,$3::boolean)", [ident(name), ...state]);
    }
    const again = await capture(db, archive.tables, archive.sequences);
    if (JSON.stringify(again.tables) !== JSON.stringify(archive.tables) ||
        JSON.stringify(again.sequences) !== JSON.stringify(archive.sequences)) throw Error("Round trip mismatch");
    console.log("PASS temporary PostgreSQL restore", archive.tables.length, "tables",
      archive.tables.reduce((n, t) => n + t.rows.length, 0), "rows", foreignKeys.length, "foreign keys",
      archive.sequences.length, "sequences", archive.uploads?.length ?? 0, "uploads");
  } finally { await db.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [action, path] = process.argv.slice(2);
  try {
    if (action === "save" || action === "older-copy") {
      const data = await readPreview(action === "older-copy");
      const saved = saveArchive(data);
      await verifySql(loadArchive(join("var/backups", saved)));
    } else if (action === "verify") await verifySql(loadArchive(path));
    else if (action === "portable") saveArchive(loadArchive(path), true);
    else if (action === "physical" || action === "legacy") {
      const root = action === "legacy" ? "var/ui-postgres-hub-backup" : "var/ui-postgres";
      const files = tree(root, true);
      if (JSON.stringify(files) !== JSON.stringify(tree(root, true))) throw Error("Source is changing");
      if (!files.some(f => f.path === "PG_VERSION")) throw Error("No prior snapshot");
      saveArchive({ kind: action, at: new Date().toISOString(), files });
      console.log("PASS raw directory archived", files.filter(f => !f.directory).length, "files");
    } else throw Error("Use save, verify, portable, physical, older-copy or legacy");
  } catch (error) {
    console.error("FAIL backup", action, error.name, error.code ?? "", error.position ?? "",
      error.stack?.match(/boz-[a-z]+\.mjs:\d+/)?.[0] ?? "");
    process.exitCode = 1;
  }
}
