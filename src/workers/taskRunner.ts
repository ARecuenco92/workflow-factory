import type { Task } from '../models/Task';
import { getJobForTaskType } from '../jobs/JobFactory';
import type { WorkflowService } from '../workflows/WorkflowService';
import type { TaskRepository } from '../repositories/TaskRepository';
import { TaskStatus } from '../workflows/workflowDomain';
import { Result } from '../models/Result';
import type { ResultRepository } from '../repositories/ResultRepository';
import { serializeError } from '../utils/error';
import type { DependencyRepository } from '../repositories/DependencyRepository';

export class TaskRunner {
  constructor(
    private taskRepository: TaskRepository,
    private resultRepository: ResultRepository,
    private dependencyRepository: DependencyRepository,
    private workflowService: WorkflowService
  ) {}

  private async markInProgress(task: Task): Promise<void> {
    task.status = TaskStatus.InProgress;
    task.progress = 'starting job...';
    await this.taskRepository.update(task.taskId, task);
  }

  private async markCompleted(task: Task, output: unknown): Promise<void> {
    const result = new Result();
    result.taskId = task.taskId;
    result.data = JSON.stringify(output ?? {});
    await this.resultRepository.create(result);

    task.resultId = result.resultId;
    task.status = TaskStatus.Completed;
    task.progress = null;
    await this.taskRepository.update(task.taskId, task);
  }

  private async markFailed(task: Task, error: unknown): Promise<void> {
    const result = new Result();
    result.taskId = task.taskId;
    result.data = JSON.stringify(serializeError(error));
    await this.resultRepository.create(result);

    task.resultId = result.resultId;
    task.status = TaskStatus.Failed;
    task.progress = null;
    await this.taskRepository.update(task.taskId, task);
  }

  private async unlockDependentTasks(task: Task): Promise<Task[]> {
    await this.dependencyRepository.resolveTaskDependencies(task.taskId);

    return this.taskRepository.unblockTasks();
  }

  /**
   * Runs the appropriate job based on the task's type, managing the task's status.
   * @param task - The task entity that determines which job to run.
   * @throws If the job fails, it rethrows the error.
   */
  async run(task: Task): Promise<void> {
    await this.markInProgress(task);

    const job = getJobForTaskType(task.taskType);

    try {
      console.log(`Starting job ${task.taskType} for task ${task.taskId}...`);
      // Get task input
      const input = await this.taskRepository.getTaskInputRows(task);

      // Run job
      const taskResult = await job.run(task, input);

      // Mark task as completed & unlock dependant task
      console.log(`Job ${task.taskType} for task ${task.taskId} completed successfully.`);
      await this.markCompleted(task, taskResult);
      await this.unlockDependentTasks(task);
    } catch (error) {
      console.error(`Error running job ${task.taskType} for task ${task.taskId}:`, error);
      await this.markFailed(task, error);
      throw error;
    } finally {
      // Refresh workflow status
      await this.workflowService.refresh(task.workflow.workflowId);
    }
  }
}
