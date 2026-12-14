/** Append-only audit rows written inside the caller's transaction. */
export type AuditEntry = {
  actorId?: string | null;
  module: string;
  action: string;
  entity: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  ip?: string | null;
};

type AuditTx = {
  auditLog: {
    create: (args: {
      data: {
        actorId?: string | null;
        module: string;
        action: string;
        entity: string;
        entityId: string;
        before?: object;
        after?: object;
        ip?: string | null;
      };
    }) => Promise<unknown>;
  };
};

export async function writeAudit(tx: AuditTx, entry: AuditEntry) {
  await tx.auditLog.create({
    data: {
      actorId: entry.actorId ?? null,
      module: entry.module,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      before: entry.before === undefined ? undefined : (entry.before as object),
      after: entry.after === undefined ? undefined : (entry.after as object),
      ip: entry.ip ?? null,
    },
  });
}
