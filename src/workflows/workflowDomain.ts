import type { Workflow } from '../models/Workflow';

export enum TaskStatus {
  Queued = 'queued',
  Blocked = 'blocked',
  InProgress = 'in_progress',
  Completed = 'completed',
  Failed = 'failed'
}

export enum WorkflowStatus {
  Initial = 'initial',
  InProgress = 'in_progress',
  Completed = 'completed',
  Failed = 'failed'
}

const TERMINAL_TASK_STATUSES = new Set([TaskStatus.Completed, TaskStatus.Failed, TaskStatus.Blocked]);
const FINISHED_WORKFLOW_STATUSES = new Set([WorkflowStatus.Completed, WorkflowStatus.Failed]);

export function isWorkflowSettled({ tasks }: Workflow) {
  return tasks.every((t) => TERMINAL_TASK_STATUSES.has(t.status));
}

export function isWorkflowFinished({ status }: Workflow) {
  return FINISHED_WORKFLOW_STATUSES.has(status);
}

export function computeWorkflowStatus(workflow: Workflow): WorkflowStatus {
  const isSettled = isWorkflowSettled(workflow);

  if (isSettled) {
    const anyFailed = workflow.tasks.some((t) => t.status === TaskStatus.Failed || t.status === TaskStatus.Blocked);

    return anyFailed ? WorkflowStatus.Failed : WorkflowStatus.Completed;
  }

  return WorkflowStatus.InProgress;
}

export function getWorkflowSummary({ tasks }: Workflow) {
  const summary = { totalTasks: tasks.length, completedTasks: 0, failedTasks: 0, blockedTasks: 0 };

  for (const { status } of tasks) {
    if (status === TaskStatus.Completed) {
      summary.completedTasks++;
    } else if (status === TaskStatus.Failed) {
      summary.failedTasks++;
    } else if (status === TaskStatus.Blocked) {
      summary.blockedTasks++;
    }
  }

  return summary;
}
