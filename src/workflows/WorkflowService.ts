import type { Result } from '../models/Result';
import type { Workflow } from '../models/Workflow';
import type { WorkflowRepository } from '../repositories/WorkflowRepository';
import type { ResultRepository } from '../repositories/ResultRepository';
import type { TaskStatus } from './workflowDomain';
import { computeWorkflowStatus, getWorkflowSummary, isWorkflowFinished, isWorkflowSettled } from './workflowDomain';
import { BadRequestError, NotFoundError } from '../utils/error';

export interface WorkflowTaskSummary {
  taskType: string;
  stepNumber: number;
  status: TaskStatus;
  output: unknown | null;
}

export interface WorkflowFinalResult {
  summary: {
    totalTasks: number;
    completedTasks: number;
    failedTasks: number;
    blockedTasks: number;
  };
  taskResults: WorkflowTaskSummary[];
}

export class WorkflowService {
  constructor(
    private workflowRepository: WorkflowRepository,
    private resultRepository: ResultRepository
  ) {}

  private async buildFinalResult(workflow: Workflow): Promise<WorkflowFinalResult> {
    const resultIds = workflow.tasks.map((t) => t.resultId).filter(Boolean) as string[];

    const results = resultIds.length ? await this.resultRepository.findByIds(resultIds) : [];

    const resultMap = new Map<string, Result>();
    results.forEach((result) => {
      if (result.data) {
        resultMap.set(result.resultId, result);
      }
    });

    return {
      summary: getWorkflowSummary(workflow),
      taskResults: workflow.tasks.map((task) => ({
        taskType: task.taskType,
        stepNumber: task.stepNumber,
        status: task.status,
        output: task.resultId ? JSON.parse(resultMap.get(task.resultId)?.data ?? 'null') : null
      }))
    };
  }

  async refresh(workflowId: string): Promise<void> {
    const workflow = await this.workflowRepository.findById(workflowId);

    if (workflow) {
      workflow.status = computeWorkflowStatus(workflow);

      if (isWorkflowSettled(workflow)) {
        const finalResult = await this.buildFinalResult(workflow);
        workflow.finalResult = JSON.stringify(finalResult);
      }

      await this.workflowRepository.update(workflow.workflowId, workflow);
    }
  }

  async getWorkflow(workflowId: string) {
    const workflow = await this.workflowRepository.findById(workflowId);

    if (!workflow) {
      throw new NotFoundError('Workflow not found');
    }
    return workflow;
  }

  async getWorkflowStatus(workflowId: string) {
    const workflow = await this.getWorkflow(workflowId);

    return {
      workflowId: workflow.workflowId,
      status: workflow.status,
      summary: getWorkflowSummary(workflow)
    };
  }

  async getWorkflowResult(workflowId: string) {
    const workflow = await this.getWorkflow(workflowId);

    if (!isWorkflowFinished(workflow)) {
      throw new BadRequestError('Workflow is not completed yet');
    }

    return {
      workflowId: workflow.workflowId,
      status: workflow.status,
      finalResult: workflow.finalResult && JSON.parse(workflow.finalResult)
    };
  }
}
