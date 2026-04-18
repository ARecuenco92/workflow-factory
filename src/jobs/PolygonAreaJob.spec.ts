import { describe, it, expect, vi, beforeEach } from 'vitest';
import area from '@turf/area';
import { PolygonAreaJob } from './PolygonAreaJob';
import { TaskStatus } from '../workflows/workflowDomain';
import type { Task } from '../models/Task';
import type { Workflow } from '../models/Workflow';

vi.mock('@turf/area');

const mockArea = vi.mocked(area);

const validPolygon = {
  type: 'Feature',
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [-0.1276, 51.5074],
        [-0.1276, 51.5174],
        [-0.1076, 51.5174],
        [-0.1076, 51.5074],
        [-0.1276, 51.5074]
      ]
    ]
  },
  properties: {}
};

const makeTask = (geoJson: string): Task => ({
  taskId: 'task-001',
  clientId: 'client',
  status: TaskStatus.InProgress,
  taskType: 'polygonArea',
  stepNumber: 1,
  geoJson,
  workflow: {} as Workflow
});

describe('PolygonAreaJob', () => {
  let job: PolygonAreaJob;

  beforeEach(() => {
    job = new PolygonAreaJob();
    vi.clearAllMocks();
  });

  describe('run()', () => {
    it('should calculate and return the area correctly', async () => {
      const expectedArea = 12345.67;
      mockArea.mockReturnValue(expectedArea);

      const task = makeTask(JSON.stringify(validPolygon));
      const result = await job.run(task);

      expect(result).toBe(expectedArea);
      expect(mockArea).toHaveBeenCalledOnce();
      expect(mockArea).toHaveBeenCalledWith(validPolygon);
    });

    it('should throw an Error if @turf/area fails', async () => {
      mockArea.mockImplementation(() => {
        throw new Error('turf internal error');
      });

      const task = makeTask(JSON.stringify(validPolygon));

      await expect(job.run(task)).rejects.toThrow('Error calculating the area!');
    });

    it('should throw an Error if geoJson is not valid JSON', async () => {
      const task = makeTask('not valid json {{{');

      await expect(job.run(task)).rejects.toThrow('Error calculating the area!');
    });
  });
});
