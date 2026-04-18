import { Router } from 'express';
import type { WorkflowService } from '../workflows/WorkflowService';

export const createWorkflowsRouter = (workflowService: WorkflowService) => {
  const router = Router();

  router.get('/:id/status', async (req, res, next) => {
    const { id } = req.params;

    try {
      const workflowStatus = await workflowService.getWorkflowStatus(id);
      res.status(200).json(workflowStatus);
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id/results', async (req, res, next) => {
    const { id } = req.params;

    try {
      const result = await workflowService.getWorkflowResult(id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
};
