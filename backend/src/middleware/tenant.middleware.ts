import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware';
import prisma from '../lib/prisma';

export const tenantMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const tenantId = req.headers['x-tenant-id'] as string;
  const userId = req.user?.id;

  if (!tenantId) return res.status(400).json({ error: 'Tenant ID required in x-tenant-id header' });
  if (!userId) return res.status(401).json({ error: 'Authentication required' });

  const membership = await prisma.member.findFirst({
    where: { tenantId, userId }
  });

  if (!membership) return res.status(403).json({ error: 'Access denied to this organization' });

  req.tenantId = tenantId;
  req.userRole = membership.role;
  next();
};
