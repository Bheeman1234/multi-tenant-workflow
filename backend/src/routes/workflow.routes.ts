import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth.middleware';
import { tenantMiddleware } from '../middleware/tenant.middleware';
import prisma from '../lib/prisma';

const router = Router();

router.use(authMiddleware as any);
router.use(tenantMiddleware as any);

router.get('/', async (req: AuthRequest, res) => {
  const workflows = await prisma.workflow.findMany({
    where: { tenantId: req.tenantId },
    include: { states: true, transitions: true }
  });
  res.json(workflows);
});

router.get('/:id', async (req: AuthRequest, res) => {
  const workflow = await prisma.workflow.findFirst({
    where: { id: req.params.id, tenantId: req.tenantId },
    include: { 
      states: true, 
      transitions: {
        include: { fromState: true, toState: true }
      } 
    }
  });
  if (!workflow) return res.status(404).json({ error: 'Workflow not found' });
  res.json(workflow);
});

export default router;
