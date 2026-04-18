import type { Task } from '../models/Task';
import type { TaskInputRow } from '../repositories/TaskRepository';

export interface Job {
  run(task: Task, input?: TaskInputRow[]): Promise<unknown>;
}
