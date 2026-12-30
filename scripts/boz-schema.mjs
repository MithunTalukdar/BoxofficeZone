import { spawn } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";

export async function schemaSQL() {
  // Pure diff from empty to datamodel. Never resolve the project's datasource.
  const path = resolve("prisma/schema.prisma");
  const content = readFileSync(path, "utf8");
  const engine = resolve("node_modules/@prisma/engines/schema-engine-windows.exe");
  if (!existsSync(engine)) throw new Error("Requires the installed Windows Prisma schema engine");
  const proc = spawn(engine, ["--datasource", JSON.stringify({ url: "postgresql://127.0.0.1:1/unused" })], { windowsHide: true });
  const send = (data) => proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...data }) + "\n");
  send({ id: 1, method: "diff", params: {
    from: { tag: "empty" }, to: { tag: "schemaDatamodel", files: [{ path, content }] },
    script: true, exitCode: false, filters: { externalTables: [], externalEnums: [] },
  } });
  let buffer = "", sql = "";
  for await (const chunk of proc.stdout) {
    buffer += chunk.toString();
    while (buffer.includes("\n")) {
      const line = buffer.slice(0, buffer.indexOf("\n"));
      buffer = buffer.slice(line.length + 1);
      const message = JSON.parse(line);
      if (message.method === "print") {
        sql += message.params.content;
        send({ id: message.id, result: {} });
      } else proc.stdin.end();
    }
  }
  assert.ok(sql.includes("CREATE TABLE"));
  return sql;
}
