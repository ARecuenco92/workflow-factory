import { Router } from 'express';
import type { WorkflowFactory } from '../workflows/WorkflowFactory'; // Create a folder for factories if you prefer
import path from 'path';

export const createAnalysisRouter = (workflowFactory: WorkflowFactory) => {
  const router = Router();

  router.post('/', async (req, res, next) => {
    const { clientId, geoJson } = req.body;
    const workflowFile = path.join(__dirname, '../data/example_workflow.yml');

    try {
      const workflow = await workflowFactory.createWorkflowFromYAML(workflowFile, clientId, JSON.stringify(geoJson));

      res.status(202).json({
        workflowId: workflow.workflowId,
        message: 'Workflow created and tasks queued from YAML definition.'
      });
    } catch (error) {
      next(error);
    }
  });
  return router;
};
