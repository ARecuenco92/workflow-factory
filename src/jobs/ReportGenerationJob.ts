import type { Job } from './Job';
import type { Task } from '../models/Task';
import type { TaskInputRow } from '../repositories/TaskRepository';

export class ReportGenerationJob implements Job {
  async run(task: Task, input: TaskInputRow[] = []): Promise<unknown> {
    return {
      taskId: task.taskId,
      workflowReport: input.map((taskInput) => ({
        taskId: taskInput.taskId,
        type: taskInput.taskType,
        status: taskInput.taskStatus,
        resultId: taskInput.resultId,
        output: taskInput.resultOutput
      }))
    };
  }
}
