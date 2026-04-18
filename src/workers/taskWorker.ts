import type { TaskRunner } from './taskRunner';
import type { TaskRepository } from '../repositories/TaskRepository';

export async function taskWorker(taskRunner: TaskRunner, taskRepository: TaskRepository) {
  while (true) {
    const task = await taskRepository.findOne();

    if (task) {
      try {
        await taskRunner.run(task);
      } catch (error) {
        console.error('Task execution failed. Task status has already been updated by TaskRunner.');
        console.error(error);
      }
    }

    // Wait before checking for the next task again
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
}
