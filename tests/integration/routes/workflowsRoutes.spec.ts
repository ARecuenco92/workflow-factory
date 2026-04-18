import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createWorkflowsRouter } from './../../../src/routes/workflowsRoutes';
import { ApplicationError, BadRequestError, NotFoundError } from './../../../src/utils/error';
import { WorkflowStatus } from './../../../src/workflows/workflowDomain';

const mockWorkflowService = {
  getWorkflowStatus: vi.fn(),
  getWorkflowResult: vi.fn()
};

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/workflows', createWorkflowsRouter(mockWorkflowService as never));
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ApplicationError) {
      res.status(err.statusCode).json({ message: err.message, code: err.code });
      return;
    }
    res.status(500).json({ message: 'Internal server error', code: 'INTERNAL_ERROR' });
  });
  return app;
}

const WORKFLOW_ID = '3433c76d-f226-4c91-afb5-7dfc7accab24';

describe('GET /workflows/:id/status', () => {
  let app: ReturnType<typeof createTestApp>;

  beforeEach(() => {
    vi.clearAllMocks();
    app = createTestApp();
  });

  it('returns 200 with status and summary for an existing workflow', async () => {
    const serviceResponse = {
      workflowId: WORKFLOW_ID,
      status: WorkflowStatus.InProgress,
      summary: { totalTasks: 4, completedTasks: 2, failedTasks: 0, blockedTasks: 0 }
    };
    mockWorkflowService.getWorkflowStatus.mockResolvedValue(serviceResponse);

    const response = await request(app).get(`/workflows/${WORKFLOW_ID}/status`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(serviceResponse);
  });

  it('returns 404 with code when the workflow does not exist', async () => {
    mockWorkflowService.getWorkflowStatus.mockRejectedValue(new NotFoundError('Workflow not found'));

    const response = await request(app).get(`/workflows/${WORKFLOW_ID}/status`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Workflow not found');
    expect(response.body.code).toBe('NOT_FOUND');
  });

  it('returns 500 on an unexpected error', async () => {
    mockWorkflowService.getWorkflowStatus.mockRejectedValue(new Error('Unexpected'));

    const response = await request(app).get(`/workflows/${WORKFLOW_ID}/status`);

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('INTERNAL_ERROR');
  });
});

describe('GET /workflows/:id/results', () => {
  let app: ReturnType<typeof createTestApp>;

  beforeEach(() => {
    vi.clearAllMocks();
    app = createTestApp();
  });

  it('returns 200 with finalResult for a completed workflow', async () => {
    const serviceResponse = {
      workflowId: WORKFLOW_ID,
      status: WorkflowStatus.Completed,
      finalResult: {
        summary: { totalTasks: 4, completedTasks: 4, failedTasks: 0, blockedTasks: 0 },
        taskResults: [{ taskType: 'analysis', stepNumber: 1, status: 'completed', output: 'Brazil' }]
      }
    };
    mockWorkflowService.getWorkflowResult.mockResolvedValue(serviceResponse);

    const response = await request(app).get(`/workflows/${WORKFLOW_ID}/results`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(serviceResponse);
  });

  it('returns 400 with code when the workflow has not finished yet', async () => {
    mockWorkflowService.getWorkflowResult.mockRejectedValue(new BadRequestError('Workflow is not completed yet'));

    const response = await request(app).get(`/workflows/${WORKFLOW_ID}/results`);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Workflow is not completed yet');
    expect(response.body.code).toBe('BAD_REQUEST');
  });

  it('returns 404 with code when the workflow does not exist', async () => {
    mockWorkflowService.getWorkflowResult.mockRejectedValue(new NotFoundError('Workflow not found'));

    const response = await request(app).get(`/workflows/${WORKFLOW_ID}/results`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Workflow not found');
    expect(response.body.code).toBe('NOT_FOUND');
  });

  it('returns 500 on an unexpected error', async () => {
    mockWorkflowService.getWorkflowResult.mockRejectedValue(new Error('Unexpected'));

    const response = await request(app).get(`/workflows/${WORKFLOW_ID}/results`);

    expect(response.status).toBe(500);
    expect(response.body.code).toBe('INTERNAL_ERROR');
  });
});
