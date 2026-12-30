// Parses prisma/schema.prisma into static, typed runtime metadata for the
// native MongoDB Prisma-compatible runtime engine (src/lib/mongodb/schema-meta.generated.ts).
// Zero external dependencies; re-run whenever prisma/schema.prisma changes.
import fs from "node:fs";
import path from "node:path";

const SCHEMA_PATH = path.resolve("prisma/schema.prisma");
const OUT_PATH = path.resolve("src/lib/mongodb/schema-meta.generated.ts");

const SCALAR_TYPES = new Set([
  "String", "Int", "BigInt", "Float", "Decimal", "Boolean", "DateTime", "Json", "Bytes",
]);

function lcFirst(s) {
  return s ? s[0].toLowerCase() + s.slice(1) : s;
}

function parseFieldListArg(str) {
  const m = str.match(/\[([^\]]*)\]/);
  if (!m) return [];
  return m[1].split(",").map((s) => s.trim()).filter(Boolean);
}

function parseDefault(attrs) {
  const idx = attrs.indexOf("@default(");
  if (idx === -1) return null;
  let depth = 0;
  let start = idx + "@default(".length;
  let end = start;
  for (let i = start; i < attrs.length; i++) {
    const ch = attrs[i];
    if (ch === "(") depth++;
    else if (ch === ")") {
      if (depth === 0) { end = i; break; }
      depth--;
    }
  }
  const raw = attrs.slice(start, end).trim();
  if (raw === "now()") return { kind: "now" };
  if (raw === "cuid()" || raw === "cuid(2)") return { kind: "cuid" };
  if (raw === "uuid()" || raw === "uuid(4)" || raw === "uuid(7)") return { kind: "uuid" };
  if (raw === "autoincrement()") return { kind: "autoincrement" };
  if (raw === "true") return { kind: "value", value: true };
  if (raw === "false") return { kind: "value", value: false };
  if (raw === "[]") return { kind: "value", value: [] };
  if (/^".*"$/.test(raw)) {
    try { return { kind: "value", value: JSON.parse(raw) }; } catch { return { kind: "value", value: raw.slice(1, -1) }; }
  }
  if (/^-?\d+(\.\d+)?$/.test(raw)) return { kind: "value", value: Number(raw) };
  if (raw.startsWith("{") || raw.startsWith("[")) {
    try { return { kind: "value", value: JSON.parse(raw) }; } catch { return null; }
  }
  return { kind: "raw", value: raw };
}

function parseRelationAttr(attrs) {
  const idx = attrs.indexOf("@relation(");
  if (idx === -1) return null;
  let depth = 0;
  const start = idx + "@relation(".length;
  let end = start;
  for (let i = start; i < attrs.length; i++) {
    const ch = attrs[i];
    if (ch === "(") depth++;
    else if (ch === ")") {
      if (depth === 0) { end = i; break; }
      depth--;
    }
  }
  const body = attrs.slice(start, end).trim();
  const nameMatch = body.match(/^\s*"([^"]+)"/) || body.match(/\bname\s*:\s*"([^"]+)"/);
  const fieldsMatch = body.match(/\bfields\s*:\s*(\[[^\]]*\])/);
  const refsMatch = body.match(/\breferences\s*:\s*(\[[^\]]*\])/);
  const onDeleteMatch = body.match(/\bonDelete\s*:\s*(\w+)/);
  return {
    name: nameMatch ? nameMatch[1] : null,
    fields: fieldsMatch ? parseFieldListArg(fieldsMatch[1]) : [],
    references: refsMatch ? parseFieldListArg(refsMatch[1]) : [],
    onDelete: onDeleteMatch ? onDeleteMatch[1] : null,
  };
}

const source = fs.readFileSync(SCHEMA_PATH, "utf8");
const models = new Map();

const modelRegex = /^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm;
let match;
while ((match = modelRegex.exec(source)) !== null) {
  const modelName = match[1];
  const body = match[2];
  const lines = body.split(/\r?\n/);

  let collection = modelName;
  let pk = [];
  const uniques = [];
  const fields = {};
  const relations = {};
  const fieldMapToDb = {};
  const dbToFieldMap = {};

  for (const rawLine of lines) {
    const line = rawLine.replace(/\/\/.*$/, "").trim();
    if (!line) continue;

    if (line.startsWith("@@map(")) {
      const m = line.match(/@@map\("([^"]+)"\)/);
      if (m) collection = m[1];
      continue;
    }
    if (line.startsWith("@@id(")) {
      pk = parseFieldListArg(line);
      continue;
    }
    if (line.startsWith("@@unique(")) {
      const list = parseFieldListArg(line);
      if (list.length) uniques.push(list);
      continue;
    }
    if (line.startsWith("@@")) continue;

    const fm = line.match(/^(\w+)\s+([A-Za-z0-9_]+)(\[\])?(\?)?(.*)$/);
    if (!fm) continue;
    const [, fieldName, typeName, listMark, optMark, attrs] = fm;
    const isList = !!listMark;
    const isOptional = !!optMark;

    if (SCALAR_TYPES.has(typeName)) {
      const mapMatch = attrs.match(/@map\("([^"]+)"\)/);
      const dbName = mapMatch ? mapMatch[1] : fieldName;
      if (dbName !== fieldName) {
        fieldMapToDb[fieldName] = dbName;
        dbToFieldMap[dbName] = fieldName;
      }
      const isId = /\B@id\b|@id\b/.test(attrs);
      const isUnique = /@unique\b/.test(attrs);
      const isUpdatedAt = /@updatedAt\b/.test(attrs);
      const def = parseDefault(attrs);
      if (isId) pk = [fieldName];
      if (isUnique && !isId) uniques.push([fieldName]);
      fields[fieldName] = {
        type: typeName,
        isList,
        isOptional,
        ...(dbName !== fieldName ? { dbName } : {}),
        ...(isId ? { isId: true } : {}),
        ...(isUnique ? { isUnique: true } : {}),
        ...(isUpdatedAt ? { isUpdatedAt: true } : {}),
        ...(def ? { default: def } : {}),
      };
    } else {
      const rel = parseRelationAttr(attrs);
      relations[fieldName] = {
        target: typeName,
        isList,
        isOptional,
        name: rel?.name ?? null,
        fields: rel?.fields ?? [],
        references: rel?.references ?? [],
        onDelete: rel?.onDelete ?? null,
      };
    }
  }

  models.set(modelName, {
    name: modelName,
    delegate: lcFirst(modelName),
    collection,
    pk,
    uniques,
    fields,
    relations,
    fieldMapToDb,
    dbToFieldMap,
  });
}

// Second pass: pair inverse relations so "hasMany" / "hasOne" sides know the
// foreign key fields stored on the owning (target) model.
for (const model of models.values()) {
  for (const [relName, rel] of Object.entries(model.relations)) {
    if (rel.fields.length > 0) continue; // owning side already resolved
    const targetModel = models.get(rel.target);
    if (!targetModel) continue;

    // Find matching owning relation on targetModel.
    const candidates = Object.entries(targetModel.relations).filter(([, tr]) => {
      if (tr.target !== model.name) return false;
      if (tr.fields.length === 0) return false;
      if (rel.name && tr.name !== rel.name) return false;
      if (!rel.name && tr.name) return false;
      return true;
    });

    if (candidates.length === 1) {
      const [invName, invRel] = candidates[0];
      rel.inverseName = invName;
      rel.targetFields = invRel.fields;
      rel.targetReferences = invRel.references;
      if (invRel.onDelete) rel.inverseOnDelete = invRel.onDelete;
    } else if (candidates.length > 1) {
      // Disambiguate self/multi relations by exact name match when available.
      const exact = candidates.find(([, tr]) => tr.name === rel.name);
      if (exact) {
        rel.inverseName = exact[0];
        rel.targetFields = exact[1].fields;
        rel.targetReferences = exact[1].references;
      }
    }
    void relName;
  }
}

// Also verify every owning relation resolves cleanly to a target model.
let unresolved = 0;
for (const model of models.values()) {
  for (const [relName, rel] of Object.entries(model.relations)) {
    if (rel.fields.length === 0 && (!rel.targetFields || rel.targetFields.length === 0)) {
      console.warn(`UNRESOLVED_REL ${model.name}.${relName} -> ${rel.target}`);
      unresolved++;
    }
  }
}

const serialized = Object.fromEntries(models.entries());
const delegateToModel = Object.fromEntries([...models.values()].map((m) => [m.delegate, m.name]));

const out = `/* eslint-disable */
// AUTO-GENERATED by scripts/generate-mongo-schema-meta.mjs from prisma/schema.prisma
// Do not edit manually. Re-run: node scripts/generate-mongo-schema-meta.mjs

export type ScalarTypeName =
  | "String"
  | "Int"
  | "BigInt"
  | "Float"
  | "Decimal"
  | "Boolean"
  | "DateTime"
  | "Json"
  | "Bytes";

export type FieldDefaultMeta =
  | { kind: "now" }
  | { kind: "cuid" }
  | { kind: "uuid" }
  | { kind: "autoincrement" }
  | { kind: "value"; value: unknown }
  | { kind: "raw"; value: string };

export interface FieldMeta {
  type: ScalarTypeName;
  isList: boolean;
  isOptional: boolean;
  dbName?: string;
  isId?: boolean;
  isUnique?: boolean;
  isUpdatedAt?: boolean;
  default?: FieldDefaultMeta;
}

export interface RelationMeta {
  target: string;
  isList: boolean;
  isOptional: boolean;
  name: string | null;
  fields: string[];
  references: string[];
  onDelete: string | null;
  inverseName?: string;
  targetFields?: string[];
  targetReferences?: string[];
  inverseOnDelete?: string;
}

export interface ModelMeta {
  name: string;
  delegate: string;
  collection: string;
  pk: string[];
  uniques: string[][];
  fields: Record<string, FieldMeta>;
  relations: Record<string, RelationMeta>;
  fieldMapToDb: Record<string, string>;
  dbToFieldMap: Record<string, string>;
}

export const MONGO_SCHEMA_MODELS: Record<string, ModelMeta> = ${JSON.stringify(serialized, null, 2)};

export const DELEGATE_TO_MODEL: Record<string, string> = ${JSON.stringify(delegateToModel, null, 2)};
`;

fs.writeFileSync(OUT_PATH, out, "utf8");
console.log(JSON.stringify({ models: models.size, unresolved, bytes: Buffer.byteLength(out) }));
