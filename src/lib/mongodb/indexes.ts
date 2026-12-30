import type { Db, IndexSpecification } from "mongodb";

export const PAYMENT_REPLAY_COLLECTIONS = [
  "submission",
  "creator_earning",
  "marketing_booking",
  "donation",
  "invite_credit_purchase",
  "membership_subscription",
  "organizer_streaming_plan",
] as const;

export interface EnsureIndexesResult {
  created: string[];
  skipped: string[];
}

async function ensureOneIndex(
  db: Db,
  collectionName: string,
  key: IndexSpecification,
  indexName: string,
  opts: { unique?: boolean; partialFilterExpression?: Record<string, unknown> },
  result: EnsureIndexesResult,
) {
  const col = db.collection(collectionName);
  const existing = await col.listIndexes().toArray();
  const keyJson = JSON.stringify(key);
  const matched = existing.some((idx) => {
    if (JSON.stringify(idx.key) !== keyJson) return false;
    if (!!idx.unique !== !!opts.unique) return false;
    if (opts.partialFilterExpression && !idx.partialFilterExpression) return false;
    return true;
  });
  const label = `${collectionName}.${indexName}`;
  if (matched) {
    result.skipped.push(label);
    return;
  }
  await col.createIndex(key, { name: indexName, ...opts });
  result.created.push(label);
}

// Better Auth's mongodbAdapter writes `_id` and omits `id`. Snapshots exported
// by scripts/boz-mongo.mjs carry a non-partial unique index on `{ id: 1 }`
// (e.g. `sql_0`), which causes E11000 `{ id: null }` on the second insert.
// Replacing it with a partial unique index keeps uniqueness for migrated docs
// with string `id` while allowing Better Auth inserts that omit `id`.
const BETTER_AUTH_COLLECTIONS = ["user", "session", "account", "verification", "two_factor"] as const;

async function relaxLegacyIdIndex(db: Db, collectionName: string, result: EnsureIndexesResult) {
  const col = db.collection(collectionName);
  const existing = await col.listIndexes().toArray();
  const legacy = existing.find(
    (idx) =>
      idx.name !== "_id_" &&
      idx.unique &&
      JSON.stringify(idx.key) === '{"id":1}' &&
      !idx.partialFilterExpression,
  );
  if (legacy?.name) {
    await col.dropIndex(legacy.name);
    await col.createIndex(
      { id: 1 },
      {
        name: `boz_${collectionName}_id_partial_uniq`,
        unique: true,
        partialFilterExpression: { id: { $type: "string" } },
      },
    );
    result.created.push(`${collectionName}.boz_${collectionName}_id_partial_uniq`);
  } else if (
    existing.some(
      (idx) =>
        idx.unique &&
        JSON.stringify(idx.key) === '{"id":1}' &&
        Boolean(idx.partialFilterExpression),
    )
  ) {
    result.skipped.push(`${collectionName}.boz_${collectionName}_id_partial_uniq`);
  }
}

// Idempotent index setup safe to run on both fresh MongoDB databases and
// snapshots imported via scripts/boz-mongo.mjs (skips equivalent sql_* indexes).
export async function ensureCoreMongoIndexes(db: Db): Promise<EnsureIndexesResult> {
  const result: EnsureIndexesResult = { created: [], skipped: [] };

  for (const colName of BETTER_AUTH_COLLECTIONS) {
    await relaxLegacyIdIndex(db, colName, result);
  }

  // Identity, RBAC, sessions, and audit logs.
  await ensureOneIndex(db, "user", { email: 1 }, "boz_user_email_uniq", { unique: true }, result);
  await ensureOneIndex(db, "session", { token: 1 }, "boz_session_token_uniq", { unique: true }, result);
  await ensureOneIndex(db, "session", { userId: 1 }, "boz_session_userId", {}, result);
  await ensureOneIndex(db, "account", { userId: 1 }, "boz_account_userId", {}, result);
  await ensureOneIndex(
    db,
    "admin_role_permission",
    { roleId: 1, channel: 1 },
    "boz_admin_role_perm_uniq",
    { unique: true },
    result,
  );
  await ensureOneIndex(db, "activity_log", { createdAt: -1 }, "boz_activity_log_createdAt", {}, result);
  await ensureOneIndex(db, "wallet_adjustment", { userId: 1, role: 1, createdAt: -1 }, "boz_wallet_adj_user_role", {}, result);

  // Phase 5 catalog, judging, support, review, notification, screening, and cleanup indexes.
  await ensureOneIndex(db, "festival", { visibility: 1, approvalStatus: 1, suspended: 1, createdAt: -1 }, "boz_festival_public_idx", {}, result);
  await ensureOneIndex(db, "festival", { organizerId: 1, publishedAt: 1 }, "boz_festival_org_pub_idx", {}, result);
  await ensureOneIndex(db, "project", { creatorId: 1, visibility: 1 }, "boz_project_creator_vis_idx", {}, result);
  await ensureOneIndex(db, "submission", { organizerId: 1, createdAt: -1 }, "boz_submission_org_idx", {}, result);
  await ensureOneIndex(db, "submission", { creatorId: 1, createdAt: -1 }, "boz_submission_creator_idx", {}, result);
  await ensureOneIndex(db, "judge", { userId: 1, festivalId: 1 }, "boz_judge_user_fest_idx", {}, result);
  await ensureOneIndex(db, "notification", { userId: 1, audience: 1, createdAt: -1 }, "boz_notification_inbox_idx", {}, result);
  await ensureOneIndex(db, "support_ticket", { requesterId: 1, createdAt: -1 }, "boz_support_req_idx", {}, result);
  await ensureOneIndex(db, "review", { festivalId: 1, visibility: 1, createdAt: -1 }, "boz_review_fest_vis_idx", {}, result);
  await ensureOneIndex(db, "screening_playlist", { festivalId: 1, status: 1 }, "boz_playlist_fest_status_idx", {}, result);
  await ensureOneIndex(db, "video_asset", { purpose: 1, createdAt: 1 }, "boz_video_asset_purpose_idx", {}, result);

  // DB-level cross-user payment replay protection (allows multiple nulls).
  for (const name of PAYMENT_REPLAY_COLLECTIONS) {
    for (const field of ["paypalCaptureId", "razorpayPaymentId"]) {
      await ensureOneIndex(
        db,
        name,
        { [field]: 1 },
        `boz_replay_uniq_${field}`,
        { unique: true, partialFilterExpression: { [field]: { $type: "string" } } },
        result,
      );
    }
  }
  for (const field of ["paypalCaptureId", "razorpayPaymentId"]) {
    await ensureOneIndex(
      db,
      "ticket_order",
      { [field]: 1, ticketTypeId: 1 },
      `boz_replay_uniq_${field}_ticketTypeId`,
      { unique: true, partialFilterExpression: { [field]: { $type: "string" } } },
      result,
    );
  }

  return result;
}
