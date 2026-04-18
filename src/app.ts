import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import type { DataSource } from 'typeorm';

import { Task } from './models/Task';
import { Workflow } from './models/Workflow';
import { Result } from './models/Result';
import { Dependency } from './models/Dependency';

import { TaskRepository } from './repositories/TaskRepository';
import { WorkflowRepository } from './repositories/WorkflowRepository';
import { ResultRepository } from './repositories/ResultRepository';
import { DependencyRepository } from './repositories/DependencyRepository';

import { WorkflowFactory } from './workflows/WorkflowFactory';
import { WorkflowService } from './workflows/WorkflowService';
import { TaskRunner } from './workers/taskRunner';

import { createAnalysisRouter } from './routes/analysisRoutes';
import { createWorkflowsRouter } from './routes/workflowsRoutes';
import defaultRoute from './routes/defaultRoute';
import { ApplicationError } from './utils/error';

export interface AppContainer {
  app: express.Application;
  taskRunner: TaskRunner;
  taskRepository: TaskRepository;
}

export function createApp(dataSource: DataSource): AppContainer {
  // Repositories
  const taskRepository = new TaskRepository(dataSource.getRepository(Task));
  const workflowRepository = new WorkflowRepository(dataSource.getRepository(Workflow));
  const resultRepository = new ResultRepository(dataSource.getRepository(Result));
  const dependencyRepository = new DependencyRepository(dataSource.getRepository(Dependency));

  // Business domain
  const workflowFactory = new WorkflowFactory(workflowRepository, taskRepository, dependencyRepository);
  const workflowService = new WorkflowService(workflowRepository, resultRepository);

  // Task runner
  const taskRunner = new TaskRunner(taskRepository, resultRepository, dependencyRepository, workflowService);

  // Express app
  const app = express();
  app.use(express.json());
  app.use('/', defaultRoute);
  app.use('/analysis', createAnalysisRouter(workflowFactory));
  app.use('/workflows', createWorkflowsRouter(workflowService));

  // Global error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ApplicationError) {
      console.debug('Handled error:', err);
      res.status(err.statusCode).json({ message: err.message, code: err.code });
      return;
    }
    console.error('Unhandled error:', err);
    res.status(500).json({ message: 'Internal server error', code: 'INTERNAL_ERROR' });
  });

  return { app, taskRunner, taskRepository };
}
