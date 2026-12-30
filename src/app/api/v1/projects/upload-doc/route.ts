import crypto from "node:crypto";
import path from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth, prisma } from "@/lib/auth";
import { classifyProjectUploadExtension, DIRECT_UPLOAD_MAX_BYTES, MIME_BY_EXT } from "@/lib/project-doc-upload";
import { kvGet, kvSet } from "@/lib/server/boz-store";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const PRIVATE_DOC_ROOT = path.join(process.cwd(), "var", "private-docs");

type PrivateDocMeta = {
  id: string;
  ownerUserId: string;
  filename: string;
  ext: string;
  category: string;
  sizeBytes: number;
  sha256: string;
  createdAt: string;
};

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user || session.user.suspended) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Attach a supported file." } }, { status: 400, headers: NO_STORE });
  }
  const classified = classifyProjectUploadExtension(file.name);
  if (!classified) {
    return NextResponse.json(
      {
        error: {
          code: "UNSUPPORTED_FORMAT",
          message: "Supported formats: PDF, DOC, DOCX, FDX, FOUNTAIN, TXT, RTF, MP3, WAV, AAC, FLAC, M4A, JPG, PNG, WEBP, MP4, MOV.",
        },
      },
      { status: 400, headers: NO_STORE },
    );
  }
  const maxBytes = DIRECT_UPLOAD_MAX_BYTES[classified.category];
  if (file.size <= 0 || file.size > maxBytes) {
    return NextResponse.json(
      { error: { code: "FILE_TOO_LARGE", message: `Max size for ${classified.category} is ${Math.round(maxBytes / (1024 * 1024))} MB.` } },
      { status: 400, headers: NO_STORE },
    );
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
  const id = crypto.randomUUID();
  const safeStored = `${id}.${classified.ext}`;
  await mkdir(PRIVATE_DOC_ROOT, { recursive: true });
  await writeFile(path.join(PRIVATE_DOC_ROOT, safeStored), buf, { flag: "wx" });

  const meta: PrivateDocMeta = {
    id,
    ownerUserId: session.user.id,
    filename: path.basename(file.name).slice(0, 140),
    ext: classified.ext,
    category: classified.category,
    sizeBytes: buf.byteLength,
    sha256,
    createdAt: new Date().toISOString(),
  };
  await kvSet("private-doc", id, meta);

  return NextResponse.json(
    {
      data: {
        id,
        filename: meta.filename,
        category: meta.category,
        ext: meta.ext,
        sizeBytes: meta.sizeBytes,
        url: `/api/v1/projects/upload-doc?id=${id}`,
      },
    },
    { status: 201, headers: NO_STORE },
  );
}

export async function GET(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user || session.user.suspended) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  }
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^[a-f0-9-]{36}$/.test(id)) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid document id." } }, { status: 400, headers: NO_STORE });
  }
  const meta = await kvGet<PrivateDocMeta>("private-doc", id);
  if (!meta) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Document not found." } }, { status: 404, headers: NO_STORE });
  }
  const userRow = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isAdmin: true } });
  if (meta.ownerUserId !== session.user.id && !userRow?.isAdmin) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Access denied." } }, { status: 403, headers: NO_STORE });
  }

  const fileBuf = await readFile(path.join(PRIVATE_DOC_ROOT, `${meta.id}.${meta.ext}`)).catch(() => null);
  if (!fileBuf) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Stored file missing." } }, { status: 404, headers: NO_STORE });
  }
  const safeName = meta.filename.replace(/["\r\n]/g, "_");
  return new NextResponse(fileBuf, {
    headers: {
      ...NO_STORE,
      "Content-Type": MIME_BY_EXT[meta.ext] ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename="${safeName}"`,
    },
  });
}
