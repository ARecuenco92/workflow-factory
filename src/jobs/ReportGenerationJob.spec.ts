import { describe, it, expect, beforeEach } from 'vitest';
import { ReportGenerationJob } from './ReportGenerationJob';
import type { Task } from '../models/Task';
import type { TaskInputRow } from '../repositories/TaskRepository';
import { TaskStatus, WorkflowStatus } from '../workflows/workflowDomain';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    taskId: 'task-report',
    clientId: 'client-1',
    geoJson: '{}',
    status: TaskStatus.InProgress,
    taskType: 'report',
    stepNumber: 4,
    workflow: {
      workflowId: 'wf-1',
      clientId: 'client-1',
      status: WorkflowStatus.InProgress,
      finalResult: null,
      tasks: []
    },
    ...overrides
  };
}

function makeInputRow(overrides: Partial<TaskInputRow> = {}): TaskInputRow {
  return {
    taskId: 'task-1',
    taskType: 'polygonArea',
    taskStatus: TaskStatus.Completed,
    stepNumber: 1,
    resultId: 'result-1',
    resultOutput: JSON.stringify({ area: 12345.67 }),
    ...overrides
  };
}

describe('ReportGenerationJob', () => {
  let job: ReportGenerationJob;

  beforeEach(() => {
    job = new ReportGenerationJob();
  });

  describe('run()', () => {
    it('always includes the report task id in the output', async () => {
      const task = makeTask({ taskId: 'task-report-99' });

      const result = (await job.run(task)) as { taskId: string };

      expect(result.taskId).toBe('task-report-99');
    });

    it('returns an empty workflowReport when no input rows are provided', async () => {
      const result = (await job.run(makeTask(), [])) as { workflowReport: unknown[] };

      expect(result.workflowReport).toEqual([]);
    });

    it('maps a single input row to the correct report shape', async () => {
      const row = makeInputRow({
        taskId: 'task-1',
        taskType: 'polygonArea',
        taskStatus: TaskStatus.Completed,
        resultId: 'result-1',
        resultOutput: '{"area":42}'
      });

      const result = (await job.run(makeTask(), [row])) as { workflowReport: unknown[] };

      expect(result.workflowReport).toEqual([
        {
          taskId: 'task-1',
          type: 'polygonArea',
          status: TaskStatus.Completed,
          resultId: 'result-1',
          output: '{"area":42}'
        }
      ]);
    });

    it('maps multiple input rows preserving order', async () => {
      const rows = [
        makeInputRow({ taskId: 'task-1', taskType: 'analysis', stepNumber: 1 }),
        makeInputRow({ taskId: 'task-2', taskType: 'polygonArea', stepNumber: 2 }),
        makeInputRow({ taskId: 'task-3', taskType: 'notification', stepNumber: 3 })
      ];

      const result = (await job.run(makeTask(), rows)) as { workflowReport: Array<{ taskId: string }> };

      expect(result.workflowReport).toHaveLength(3);
      expect(result.workflowReport.map((r) => r.taskId)).toEqual(['task-1', 'task-2', 'task-3']);
    });

    it('passes through a null resultOutput without modification', async () => {
      const row = makeInputRow({ resultOutput: null });

      const result = (await job.run(makeTask(), [row])) as { workflowReport: Array<{ output: unknown }> };

      expect(result.workflowReport[0].output).toBeNull();
    });

    it('passes through a failed task row correctly', async () => {
      const row = makeInputRow({
        taskId: 'task-2',
        taskType: 'polygonArea',
        taskStatus: TaskStatus.Failed,
        resultOutput: JSON.stringify({ name: 'Error', message: 'Invalid GeoJSON' })
      });

      const result = (await job.run(makeTask(), [row])) as { workflowReport: Array<{ status: string }> };

      expect(result.workflowReport[0].status).toBe(TaskStatus.Failed);
    });
  });
});
