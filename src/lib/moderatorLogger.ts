import prisma from "@/lib/prisma";

export async function logModeratorAction(params: {
  moderatorId: string;
  actionType: "ORDER_CREATE" | "ORDER_STATUS_UPDATE" | "PRODUCT_ADD" | "PRODUCT_UPDATE" | "COUPON_CREATE" | "COUPON_DELETE";
  entityId?: string;
  details: string;
  metadata?: Record<string, any>;
}) {
  try {
    return await prisma.moderatorAction.create({
      data: {
        moderatorId: params.moderatorId,
        actionType: params.actionType,
        entityId: params.entityId,
        details: params.details,
        metadata: params.metadata ? JSON.stringify(params.metadata) : null,
      },
    });
  } catch (error) {
    console.error("Failed to log moderator action:", error);
    return null;
  }
}
