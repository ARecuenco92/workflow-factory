import { describe, it, expect } from 'vitest';
import type { Task } from '../models/Task';
import type { Workflow } from '../models/Workflow';
import {
  TaskStatus,
  WorkflowStatus,
  isWorkflowSettled,
  isWorkflowFinished,
  computeWorkflowStatus,
  getWorkflowSummary
} from './workflowDomain';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    taskId: 'task-1',
    clientId: 'client-1',
    geoJson: '{}',
    status: TaskStatus.Queued,
    taskType: 'polygonArea',
    stepNumber: 1,
    workflow: null as unknown as Workflow,
    ...overrides
  };
}

function makeWorkflow(tasks: Task[], overrides: Partial<Workflow> = {}): Workflow {
  return {
    workflowId: 'wf-1',
    clientId: 'client-1',
    status: WorkflowStatus.InProgress,
    finalResult: null,
    tasks,
    ...overrides
  };
}

describe('isWorkflowSettled', () => {
  it('returns true when all tasks are completed', () => {
    const workflow = makeWorkflow([
      makeTask({ status: TaskStatus.Completed }),
      makeTask({ status: TaskStatus.Completed })
    ]);
    expect(isWorkflowSettled(workflow)).toBe(true);
  });

  it('returns true when all tasks are failed', () => {
    const workflow = makeWorkflow([makeTask({ status: TaskStatus.Failed }), makeTask({ status: TaskStatus.Failed })]);
    expect(isWorkflowSettled(workflow)).toBe(true);
  });

  it('returns true when all tasks are blocked', () => {
    const workflow = makeWorkflow([makeTask({ status: TaskStatus.Blocked }), makeTask({ status: TaskStatus.Blocked })]);
    expect(isWorkflowSettled(workflow)).toBe(true);
  });

  it('returns true when tasks have a mix of terminal statuses', () => {
    const workflow = makeWorkflow([
      makeTask({ status: TaskStatus.Completed }),
      makeTask({ status: TaskStatus.Failed }),
      makeTask({ status: TaskStatus.Blocked })
    ]);
    expect(isWorkflowSettled(workflow)).toBe(true);
  });

  it('returns false when any task is still queued', () => {
    const workflow = makeWorkflow([
      makeTask({ status: TaskStatus.Completed }),
      makeTask({ status: TaskStatus.Queued })
    ]);
    expect(isWorkflowSettled(workflow)).toBe(false);
  });

  it('returns false when any task is in progress', () => {
    const workflow = makeWorkflow([
      makeTask({ status: TaskStatus.Completed }),
      makeTask({ status: TaskStatus.InProgress })
    ]);
    expect(isWorkflowSettled(workflow)).toBe(false);
  });

  it('returns true for a workflow with no tasks', () => {
    // every() on an empty array returns true by vacuous truth
    const workflow = makeWorkflow([]);
    expect(isWorkflowSettled(workflow)).toBe(true);
  });
});

describe('isWorkflowFinished', () => {
  it('returns true when the workflow status is completed', () => {
    expect(isWorkflowFinished(makeWorkflow([], { status: WorkflowStatus.Completed }))).toBe(true);
  });

  it('returns true when the workflow status is failed', () => {
    expect(isWorkflowFinished(makeWorkflow([], { status: WorkflowStatus.Failed }))).toBe(true);
  });

  it('returns false when the workflow status is initial', () => {
    expect(isWorkflowFinished(makeWorkflow([], { status: WorkflowStatus.Initial }))).toBe(false);
  });

  it('returns false when the workflow status is in_progress', () => {
    expect(isWorkflowFinished(makeWorkflow([], { status: WorkflowStatus.InProgress }))).toBe(false);
  });
});

describe('computeWorkflowStatus', () => {
  it('returns InProgress when tasks are still running', () => {
    const workflow = makeWorkflow([
      makeTask({ status: TaskStatus.Completed }),
      makeTask({ status: TaskStatus.InProgress })
    ]);
    expect(computeWorkflowStatus(workflow)).toBe(WorkflowStatus.InProgress);
  });

  it('returns InProgress when tasks are queued', () => {
    const workflow = makeWorkflow([makeTask({ status: TaskStatus.Queued })]);
    expect(computeWorkflowStatus(workflow)).toBe(WorkflowStatus.InProgress);
  });

  it('returns Completed when all tasks completed successfully', () => {
    const workflow = makeWorkflow([
      makeTask({ status: TaskStatus.Completed }),
      makeTask({ status: TaskStatus.Completed })
    ]);
    expect(computeWorkflowStatus(workflow)).toBe(WorkflowStatus.Completed);
  });

  it('returns Failed when any task has failed', () => {
    const workflow = makeWorkflow([
      makeTask({ status: TaskStatus.Completed }),
      makeTask({ status: TaskStatus.Failed })
    ]);
    expect(computeWorkflowStatus(workflow)).toBe(WorkflowStatus.Failed);
  });

  it('returns Failed when any task is blocked (deadlock)', () => {
    const workflow = makeWorkflow([
      makeTask({ status: TaskStatus.Completed }),
      makeTask({ status: TaskStatus.Blocked })
    ]);
    expect(computeWorkflowStatus(workflow)).toBe(WorkflowStatus.Failed);
  });

  it('returns Failed when all tasks are blocked', () => {
    const workflow = makeWorkflow([makeTask({ status: TaskStatus.Blocked }), makeTask({ status: TaskStatus.Blocked })]);
    expect(computeWorkflowStatus(workflow)).toBe(WorkflowStatus.Failed);
  });
});

describe('getWorkflowSummary', () => {
  it('returns all zeros for an empty task list', () => {
    const summary = getWorkflowSummary(makeWorkflow([]));
    expect(summary).toEqual({
      totalTasks: 0,
      completedTasks: 0,
      failedTasks: 0,
      blockedTasks: 0
    });
  });

  it('counts completed tasks correctly', () => {
    const workflow = makeWorkflow([
      makeTask({ status: TaskStatus.Completed }),
      makeTask({ status: TaskStatus.Completed }),
      makeTask({ status: TaskStatus.Queued })
    ]);
    const summary = getWorkflowSummary(workflow);
    expect(summary.completedTasks).toBe(2);
    expect(summary.totalTasks).toBe(3);
  });

  it('counts failed tasks correctly', () => {
    const workflow = makeWorkflow([
      makeTask({ status: TaskStatus.Failed }),
      makeTask({ status: TaskStatus.Completed })
    ]);
    expect(getWorkflowSummary(workflow).failedTasks).toBe(1);
  });

  it('counts blocked tasks correctly', () => {
    const workflow = makeWorkflow([
      makeTask({ status: TaskStatus.Blocked }),
      makeTask({ status: TaskStatus.Blocked }),
      makeTask({ status: TaskStatus.Completed })
    ]);
    expect(getWorkflowSummary(workflow).blockedTasks).toBe(2);
  });

  it('does not count queued or in_progress tasks in any category', () => {
    const workflow = makeWorkflow([
      makeTask({ status: TaskStatus.Queued }),
      makeTask({ status: TaskStatus.InProgress })
    ]);
    const summary = getWorkflowSummary(workflow);
    expect(summary.completedTasks).toBe(0);
    expect(summary.failedTasks).toBe(0);
    expect(summary.blockedTasks).toBe(0);
    expect(summary.totalTasks).toBe(2);
  });
});
