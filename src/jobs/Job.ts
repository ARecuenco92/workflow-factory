import type { Task } from '../models/Task';

export interface Job {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  run(task: Task): Promise<any>;
}
