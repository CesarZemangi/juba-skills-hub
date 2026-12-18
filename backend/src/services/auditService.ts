import { prisma } from "../config/prisma";

export async function recordAudit(params: {
  actorId?: string;
  action: string;
  entity: string;
  entityId?: string;
  details?: string;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      details: params.details,
    },
  });
}
