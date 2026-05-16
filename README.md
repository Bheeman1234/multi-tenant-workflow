# Multi-Tenant Workflow Engine

A production-ready workflow management system with state-machine logic, multi-tenancy isolation, and concurrency safety.

## Features

- **Multi-Tenancy**: Data isolation using a shared database with `tenant_id` scoping.
- **Workflow Engine**: Customizable states and transitions with support for required approvals.
- **Concurrency Safety**: Optimistic locking using a `version` field to prevent lost updates.
- **Immutable Audit Trail**: Automatic logging of every state transition within the same database transaction.
- **Delegation Support**: Database-level support for temporary approval delegation.
- **Modern UI**: Built with React, Tailwind CSS, and Lucide icons.

## Prerequisites

- **Node.js**: v18 or higher
- **PostgreSQL**: Local instance or Docker
- **Docker** (Optional, for easy database setup)

## Setup Instructions

### 1. Database Setup
If you have Docker installed, run:
    docker run --name workflow-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=workflow_db -p 5432:5432 -d postgres

### 2. Backend Configuration
Navigate to the `backend` directory:
    cd backend
    npm install

Create a `.env` file from the example:
    cp .env.example .env

Update `DATABASE_URL` in `.env` if your PostgreSQL credentials differ.

### 3. Database Migration and Seeding
Initialize the database:
    npx prisma migrate dev --name init
    npx prisma db seed

This creates a default organization and a "Document Approval Workflow".

### 4. Frontend Configuration
Navigate to the `frontend` directory:
    cd ../frontend
    npm install

### 5. Running the Application
From the root directory, you can run both simultaneously:
    npm install
    npm run dev

Alternatively, run separately:
- Backend: `cd backend && npm run dev` (Port 4000)
- Frontend: `cd frontend && npm run dev` (Port 3000)

## Usage Example

1. **Login**: Use `admin@example.com` / `password123`.
2. **Select Organization**: Choose the "Main Organization".
3. **Create Item**: Click "New Request", enter a title, and click Create.
4. **Transition**: Click "View Details" on the new item. You can click "Submit for Review".
5. **Approval**: Once in "Under Review", only users with ADMIN or APPROVER roles can trigger "Approve" or "Reject".
6. **Audit**: View the "Audit Trail" at the bottom of the item detail page to see history.

## Project Structure

- `backend/prisma/schema.prisma`: The source of truth for the data model.
- `backend/src/services/item.service.ts`: Core workflow transition logic with atomic transactions.
- `backend/src/middleware/tenant.middleware.ts`: Scoping logic for multi-tenancy.
- `frontend/src/App.tsx`: Main React application logic.
- `frontend/src/api.ts`: Configured Axios client with auth and tenant headers.

## Concurrency Management
The system uses **Optimistic Concurrency Control**. When a transition is triggered, the query ensures the version number in the database matches the version the client last saw:
    where: { id: itemId, version: item.version }
    data: { version: { increment: 1 } }
If another user updated the item in the background, the version won't match, and the update will safely fail with a conflict error.
