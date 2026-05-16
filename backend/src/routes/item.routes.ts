import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth.middleware';
import { tenantMiddleware } from '../middleware/tenant.middleware';
import prisma from '../lib/prisma';
import { transitionItem } from '../services/item.service';

const router = Router();

router.use(authMiddleware as any);
router.use(tenantMiddleware as any);

// List items
router.get('/', async (req: AuthRequest, res) => {
  const items = await prisma.item.findMany({
    where: { tenantId: req.tenantId },
    include: { 
      currentState: true, 
      workflow: true 
    },
    orderBy: { version: 'desc' }
  });
  res.json(items);
});

// Get single item with history
router.get('/:id', async (req: AuthRequest, res) => {
  const item = await prisma.item.findFirst({
    where: { id: req.params.id, tenantId: req.tenantId },
    include: { 
      currentState: {
        include: {
          fromTrans: {
            include: { toState: true }
          }
        }
      },
      workflow: true,
      auditLogs: {
        include: { user: { select: { email: true } } },
        orderBy: { createdAt: 'desc' }
      }
    }
  });
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json(item);
});

// Create item
router.post('/', async (req: AuthRequest, res) => {
  const { workflowId, title, data } = req.body;
  
  const workflow = await prisma.workflow.findFirst({
    where: { id: workflowId, tenantId: req.tenantId },
    include: { states: true }
  });

  if (!workflow) return res.status(400).json({ error: 'Invalid workflow' });
  
  const initialState = workflow.states.find(s => s.isInitial);
  if (!initialState) return res.status(400).json({ error: 'Workflow has no initial state' });

  const item = await prisma.item.create({
    data: {
      tenantId: req.tenantId!,
      workflowId,
      currentStateId: initialState.id,
      creatorId: req.user!.id,
      title,
      data: data || {},
    }
  });

  await prisma.auditLog.create({
    data: {
      itemId: item.id,
      userId: req.user!.id,
      action: 'CREATED',
      details: { initialState: initialState.name }
    }
  });

  res.json(item);
});

// Transition item
router.post('/:id/transition', async (req: AuthRequest, res) => {
  const { transitionId } = req.body;
  try {
    const updated = await transitionItem(
      req.params.id,
      transitionId,
      req.user!.id,
      req.tenantId!
    );
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
