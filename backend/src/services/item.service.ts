import prisma from '../lib/prisma';

export const transitionItem = async (
  itemId: string, 
  transitionId: string, 
  userId: string, 
  tenantId: string
) => {
  return await prisma.$transaction(async (tx) => {
    // 1. Fetch item and transition with tenant scope
    const item = await tx.item.findFirst({ 
      where: { id: itemId, tenantId },
      include: { currentState: true }
    });
    
    const transition = await tx.transition.findUnique({ 
      where: { id: transitionId } 
    });

    if (!item || !transition || item.currentStateId !== transition.fromStateId) {
      throw new Error("Invalid transition for current state");
    }

    // 2. Check if transition requires approval
    if (transition.requiresApproval) {
      // Check if user has an active delegation for this action or is directly authorized
      // For simplicity, we check if the user is an APPROVER or ADMIN in this tenant
      const membership = await tx.member.findFirst({
        where: { userId, tenantId, role: { in: ['ADMIN', 'APPROVER'] } }
      });

      if (!membership) {
        // Check delegations
        const delegation = await tx.delegation.findFirst({
          where: {
            delegateeId: userId,
            startDate: { lte: new Date() },
            endDate: { gte: new Date() }
          }
        });
        if (!delegation) throw new Error("Unauthorized to approve this transition");
      }

      // Check if there are pending approvals that must be cleared (if implementation requires explicit approval records)
      // In this basic version, the action of clicking the transition *is* the approval.
    }

    // 3. Perform transition with Optimistic Locking
    // We update based on the ID and the current version to prevent race conditions
    const updatedItemResult = await tx.item.updateMany({
      where: { 
        id: itemId, 
        version: item.version,
        tenantId 
      },
      data: { 
        currentStateId: transition.toStateId,
        version: { increment: 1 } 
      }
    });

    if (updatedItemResult.count === 0) {
      throw new Error("Concurrency conflict: The item was modified by another process.");
    }

    // 4. Immutable Audit Log
    await tx.auditLog.create({
      data: {
        itemId,
        userId,
        action: 'STATE_TRANSITION',
        details: { 
          transitionName: transition.name,
          from: item.currentState.name, 
          to: (await tx.state.findUnique({ where: { id: transition.toStateId } }))?.name 
        }
      }
    });

    return await tx.item.findUnique({ where: { id: itemId } });
  });
};
