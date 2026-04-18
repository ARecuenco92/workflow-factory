import type { Job } from './Job';
import type { Task } from '../models/Task';

export interface TaskInput {
  taskId: string;
  taskType: string;
  taskStatus: string;
  stepNumber: number;
  resultId: string;
  resultOutput: string | null;
}

export class ReportGenerationJob implements Job {
  async run(task: Task, input: TaskInput[] = []): Promise<unknown> {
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
