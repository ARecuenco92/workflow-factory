import 'reflect-metadata';
import type { Request, Response, NextFunction } from 'express';
import express from 'express';
import { createAnalysisRouter } from './routes/analysisRoutes';
import defaultRoute from './routes/defaultRoute';
import { taskWorker } from './workers/taskWorker';
import { AppDataSource } from './data-source';
import type { DataSource } from 'typeorm';
import { TaskRepository } from './repositories/TaskRepository';
import { Task } from './models/Task';
import { Dependency } from './models/Dependency';
import { Result } from './models/Result';
import { Workflow } from './models/Workflow';
import { DependencyRepository } from './repositories/DependencyRepository';
import { ResultRepository } from './repositories/ResultRepository';
import { WorkflowRepository } from './repositories/WorkflowRepository';
import { WorkflowService } from './workflows/WorkflowService';
import { TaskRunner } from './workers/taskRunner';
import { WorkflowFactory } from './workflows/WorkflowFactory';
import { ApplicationError } from './utils/error';

AppDataSource.initialize()
  .then((dataSource: DataSource) => {
    // Start the worker after successful DB connection

    // Init dependencies

    // Repositories
    const taskRepository = new TaskRepository(dataSource.getRepository(Task));
    const workflowRepository = new WorkflowRepository(dataSource.getRepository(Workflow));
    const resultRepository = new ResultRepository(dataSource.getRepository(Result));
    const dependencyRepository = new DependencyRepository(dataSource.getRepository(Dependency));

    // Business Domain
    const workflowFactory = new WorkflowFactory(workflowRepository, taskRepository, dependencyRepository);
    const workflowService = new WorkflowService(workflowRepository, resultRepository);

    // Routers
    const analysisRoutes = createAnalysisRouter(workflowFactory);

    // Task Runner
    const taskRunner = new TaskRunner(taskRepository, resultRepository, dependencyRepository, workflowService);

    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    taskWorker(taskRunner, taskRepository);

    // Init app
    const app = express();
    app.use(express.json());

    // Routes
    app.use('/', defaultRoute);
    app.use('/analysis', analysisRoutes);
    app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
      if (err instanceof ApplicationError) {
        console.debug('Handled error:', err);
        res.status(err.statusCode).json({ message: err.message, code: err.code });
        return;
      }
      console.error('Unhandled error:', err);
      res.status(500).json({ message: 'Internal server error', code: 'INTERNAL_ERROR' });
      return;
    });

    app.listen(3000, () => {
      console.log('Server is running at http://localhost:3000');
    });
  })
  .catch((error) => console.log(error));
