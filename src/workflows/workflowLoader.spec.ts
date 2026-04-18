import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fs from 'fs';
import * as yaml from 'js-yaml';
import { BadRequestError } from '../utils/error';
import { loadWorkflow } from './workflowLoader';

vi.mock('fs');
vi.mock('js-yaml');

const mockReadFileSync = vi.mocked(fs.readFileSync);
const mockYamlLoad = vi.mocked(yaml.load);

function makeWorkflowDef(steps: object[]) {
  return { name: 'test_workflow', steps };
}

describe('loadWorkflow', () => {
  beforeEach(() => {
    mockReadFileSync.mockReturnValue('yaml content' as unknown as Buffer);
  });

  it('returns a definition with multiple independent steps', () => {
    const definition = makeWorkflowDef([
      { taskType: 'analysis', stepNumber: 1 },
      { taskType: 'polygonArea', stepNumber: 2 }
    ]);
    mockYamlLoad.mockReturnValue(definition);

    expect(() => loadWorkflow('/path.yml')).not.toThrow();
  });

  it('returns a definition where a step depends on a prior step', () => {
    const definition = makeWorkflowDef([
      { taskType: 'analysis', stepNumber: 1 },
      { taskType: 'report', stepNumber: 2, dependsOn: [1] }
    ]);
    mockYamlLoad.mockReturnValue(definition);

    expect(() => loadWorkflow('/path.yml')).not.toThrow();
  });

  it('returns a definition with a diamond dependency (two paths converge)', () => {
    const definition = makeWorkflowDef([
      { taskType: 'analysis', stepNumber: 1 },
      { taskType: 'polygonArea', stepNumber: 2, dependsOn: [1] },
      { taskType: 'notification', stepNumber: 3, dependsOn: [1] },
      { taskType: 'report', stepNumber: 4, dependsOn: [2, 3] }
    ]);
    mockYamlLoad.mockReturnValue(definition);

    expect(() => loadWorkflow('/path.yml')).not.toThrow();
  });

  it('throws BadRequestError when the workflow has a direct circular dependency', () => {
    const definition = makeWorkflowDef([
      { taskType: 'a', stepNumber: 1, dependsOn: [2] },
      { taskType: 'b', stepNumber: 2, dependsOn: [1] }
    ]);
    mockYamlLoad.mockReturnValue(definition);

    expect(() => loadWorkflow('/path.yml')).toThrow(BadRequestError);
    expect(() => loadWorkflow('/path.yml')).toThrow('Invalid workflow!');
  });

  it('throws BadRequestError when the workflow has a longer circular chain', () => {
    const definition = makeWorkflowDef([
      { taskType: 'a', stepNumber: 1, dependsOn: [3] },
      { taskType: 'b', stepNumber: 2, dependsOn: [1] },
      { taskType: 'c', stepNumber: 3, dependsOn: [2] }
    ]);
    mockYamlLoad.mockReturnValue(definition);

    expect(() => loadWorkflow('/path.yml')).toThrow(BadRequestError);
  });

  it('throws BadRequestError when a step depends on a non-existent step number', () => {
    const definition = makeWorkflowDef([{ taskType: 'analysis', stepNumber: 1, dependsOn: [99] }]);
    mockYamlLoad.mockReturnValue(definition);

    expect(() => loadWorkflow('/path.yml')).toThrow(BadRequestError);
  });
});
