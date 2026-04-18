import { DataSource } from 'typeorm';
import { Task } from './models/Task';
import { Result } from './models/Result';
import { Workflow } from './models/Workflow';
import { Dependency } from './models/Dependency';

export const AppDataSource = new DataSource({
  type: 'sqlite',
  database: 'data/database.sqlite',
  dropSchema: true,
  entities: [Task, Result, Workflow, Dependency],
  synchronize: true,
  logging: false
});
