import { PrismaClient, Role, ApprovalStrategy } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('password123', 10);

  // 1. Create User
  const user = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: hashedPassword,
    },
  });

  // 2. Create Tenant
  const tenant = await prisma.tenant.create({
    data: {
      name: 'Main Organization',
    },
  });

  // 3. Create Membership
  await prisma.member.create({
    data: {
      userId: user.id,
      tenantId: tenant.id,
      role: Role.ADMIN,
    },
  });

  // 4. Create a Default Workflow: Document Approval
  const workflow = await prisma.workflow.create({
    data: {
      name: 'Document Approval Workflow',
      tenantId: tenant.id,
    },
  });

  const draftState = await prisma.state.create({
    data: { name: 'Draft', isInitial: true, workflowId: workflow.id },
  });

  const reviewState = await prisma.state.create({
    data: { name: 'Under Review', workflowId: workflow.id },
  });

  const approvedState = await prisma.state.create({
    data: { name: 'Approved', isFinal: true, workflowId: workflow.id },
  });

  const rejectedState = await prisma.state.create({
    data: { name: 'Rejected', isFinal: true, workflowId: workflow.id },
  });

  // Transitions
  await prisma.transition.create({
    data: {
      name: 'Submit for Review',
      workflowId: workflow.id,
      fromStateId: draftState.id,
      toStateId: reviewState.id,
      requiresApproval: false,
    },
  });

  await prisma.transition.create({
    data: {
      name: 'Approve',
      workflowId: workflow.id,
      fromStateId: reviewState.id,
      toStateId: approvedState.id,
      requiresApproval: true,
      strategy: ApprovalStrategy.SINGLE,
    },
  });

  await prisma.transition.create({
    data: {
      name: 'Reject',
      workflowId: workflow.id,
      fromStateId: reviewState.id,
      toStateId: rejectedState.id,
      requiresApproval: true,
      strategy: ApprovalStrategy.SINGLE,
    },
  });

  console.log('Seed completed successfully');
  console.log('Login Email: admin@example.com');
  console.log('Login Password: password123');
  console.log('Tenant ID:', tenant.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
