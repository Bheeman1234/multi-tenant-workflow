import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth.middleware';
import prisma from '../lib/prisma';
import { Role } from '@prisma/client';

const router = Router();

router.use(authMiddleware as any);

router.get('/', async (req: AuthRequest, res) => {
  const memberships = await prisma.member.findMany({
    where: { userId: req.user!.id },
    include: { tenant: true }
  });
  res.json(memberships.map(m => ({ id: m.tenant.id, name: m.tenant.name, role: m.role })));
});

router.post('/', async (req: AuthRequest, res) => {
  const { name } = req.body;
  try {
    const result = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({ data: { name } });
      await tx.member.create({
        data: {
          tenantId: tenant.id,
          userId: req.user!.id,
          role: Role.ADMIN
        }
      });
      return tenant;
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create organization' });
  }
});

export default router;
