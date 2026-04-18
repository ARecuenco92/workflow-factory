import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WorkflowService } from './../../../src/workflows/WorkflowService';
import { NotFoundError, BadRequestError } from './../../../src/utils/error';
import { TaskStatus, WorkflowStatus } from '../../../src/workflows/workflowDomain';
import type { Workflow } from './../../../src/models/Workflow';
import type { Task } from './../../../src/models/Task';
import type { Result } from './../../../src/models/Result';

const mockWorkflowRepo = {
  findById: vi.fn(),
  create: vi.fn(),
  update: vi.fn()
};

const mockResultRepo = {
  findByIds: vi.fn(),
  create: vi.fn()
};

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    taskId: 'task-1',
    clientId: 'client-1',
    geoJson: '{}',
    status: TaskStatus.Completed,
    taskType: 'polygonArea',
    stepNumber: 1,
    resultId: undefined,
    workflow: null as unknown as Workflow,
    ...overrides
  };
}

function makeWorkflow(overrides: Partial<Workflow> = {}): Workflow {
  return {
    workflowId: 'wf-1',
    clientId: 'client-1',
    status: WorkflowStatus.Completed,
    finalResult: JSON.stringify({
      summary: { totalTasks: 1, completedTasks: 1, failedTasks: 0, blockedTasks: 0 },
      taskResults: []
    }),
    tasks: [makeTask()],
    ...overrides
  };
}

function makeResult(overrides: Partial<Result> = {}): Result {
  return {
    resultId: 'result-1',
    taskId: 'task-1',
    data: JSON.stringify({ area: 42 }),
    ...overrides
  };
}

describe('WorkflowService', () => {
  let service: WorkflowService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new WorkflowService(mockWorkflowRepo as never, mockResultRepo as never);
  });

  describe('getWorkflowStatus', () => {
    it('returns workflowId, status and summary for an existing workflow', async () => {
      const workflow = makeWorkflow({
        status: WorkflowStatus.InProgress,
        tasks: [makeTask({ status: TaskStatus.Completed }), makeTask({ taskId: 'task-2', status: TaskStatus.Queued })]
      });
      mockWorkflowRepo.findById.mockResolvedValue(workflow);

      const result = await service.getWorkflowStatus('wf-1');

      expect(result.workflowId).toBe('wf-1');
      expect(result.status).toBe(WorkflowStatus.InProgress);
      expect(result.summary.totalTasks).toBe(2);
      expect(result.summary.completedTasks).toBe(1);
      expect(result.summary.failedTasks).toBe(0);
      expect(result.summary.blockedTasks).toBe(0);
    });

    it('throws NotFoundError when the workflow does not exist', async () => {
      mockWorkflowRepo.findById.mockResolvedValue(null);

      await expect(service.getWorkflowStatus('wf-missing')).rejects.toThrow(NotFoundError);
      await expect(service.getWorkflowStatus('wf-missing')).rejects.toThrow('Workflow not found');
    });
  });

  describe('getWorkflowResult', () => {
    it('returns workflowId, status and parsed finalResult for a finished workflow', async () => {
      const storedResult = {
        summary: { totalTasks: 1, completedTasks: 1, failedTasks: 0, blockedTasks: 0 },
        taskResults: []
      };
      const workflow = makeWorkflow({
        status: WorkflowStatus.Completed,
        finalResult: JSON.stringify(storedResult)
      });
      mockWorkflowRepo.findById.mockResolvedValue(workflow);

      const result = await service.getWorkflowResult('wf-1');

      expect(result.workflowId).toBe('wf-1');
      expect(result.status).toBe(WorkflowStatus.Completed);
      expect(result.finalResult).toEqual(storedResult);
    });

    it('throws BadRequestError when the workflow has not finished yet', async () => {
      const workflow = makeWorkflow({ status: WorkflowStatus.InProgress });
      mockWorkflowRepo.findById.mockResolvedValue(workflow);

      await expect(service.getWorkflowResult('wf-1')).rejects.toThrow(BadRequestError);
      await expect(service.getWorkflowResult('wf-1')).rejects.toThrow('Workflow is not completed yet');
    });

    it('throws NotFoundError when the workflow does not exist', async () => {
      mockWorkflowRepo.findById.mockResolvedValue(null);

      await expect(service.getWorkflowResult('wf-missing')).rejects.toThrow(NotFoundError);
    });
  });

  describe('refresh', () => {
    it('updates status to completed when all tasks have completed', async () => {
      const workflow = makeWorkflow({
        status: WorkflowStatus.InProgress,
        finalResult: null,
        tasks: [makeTask({ status: TaskStatus.Completed })]
      });
      mockWorkflowRepo.findById.mockResolvedValue(workflow);
      mockResultRepo.findByIds.mockResolvedValue([]);

      await service.refresh('wf-1');

      expect(mockWorkflowRepo.update).toHaveBeenCalledWith(
        'wf-1',
        expect.objectContaining({ status: WorkflowStatus.Completed })
      );
    });

    it('updates status to failed when any task has failed', async () => {
      const workflow = makeWorkflow({
        status: WorkflowStatus.InProgress,
        finalResult: null,
        tasks: [makeTask({ status: TaskStatus.Completed }), makeTask({ taskId: 'task-2', status: TaskStatus.Failed })]
      });
      mockWorkflowRepo.findById.mockResolvedValue(workflow);
      mockResultRepo.findByIds.mockResolvedValue([]);

      await service.refresh('wf-1');

      expect(mockWorkflowRepo.update).toHaveBeenCalledWith(
        'wf-1',
        expect.objectContaining({ status: WorkflowStatus.Failed })
      );
    });

    it('builds and stores finalResult as JSON when the workflow settles', async () => {
      const resultData = { area: 42 };
      const workflow = makeWorkflow({
        status: WorkflowStatus.InProgress,
        finalResult: null,
        tasks: [makeTask({ status: TaskStatus.Completed, resultId: 'result-1' })]
      });
      mockWorkflowRepo.findById.mockResolvedValue(workflow);
      mockResultRepo.findByIds.mockResolvedValue([makeResult({ data: JSON.stringify(resultData) })]);

      await service.refresh('wf-1');

      const updateCall = mockWorkflowRepo.update.mock.calls[0][1];
      expect(updateCall.finalResult).toBeDefined();
      const parsed = JSON.parse(updateCall.finalResult);
      expect(parsed.summary).toBeDefined();
      expect(parsed.taskResults).toHaveLength(1);
      expect(parsed.taskResults[0].output).toEqual(resultData);
    });

    it('does not build finalResult when the workflow is still in progress', async () => {
      const workflow = makeWorkflow({
        status: WorkflowStatus.InProgress,
        finalResult: null,
        tasks: [
          makeTask({ status: TaskStatus.Completed }),
          makeTask({ taskId: 'task-2', status: TaskStatus.InProgress })
        ]
      });
      mockWorkflowRepo.findById.mockResolvedValue(workflow);

      await service.refresh('wf-1');

      const updateCall = mockWorkflowRepo.update.mock.calls[0][1];
      expect(updateCall.finalResult).toBeNull();
    });

    it('does nothing when the workflow is not found', async () => {
      mockWorkflowRepo.findById.mockResolvedValue(null);

      await service.refresh('wf-missing');

      expect(mockWorkflowRepo.update).not.toHaveBeenCalled();
    });
  });
});
