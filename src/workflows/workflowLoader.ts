import * as fs from 'fs';
import * as yaml from 'js-yaml';
import { BadRequestError } from '../utils/error';

interface WorkflowStep {
  taskType: string;
  stepNumber: number;
  dependsOn: number[];
}

interface WorkflowDefinition {
  name: string;
  steps: WorkflowStep[];
}

function validateWorkflow(steps: WorkflowStep[]) {
  const completedSteps = new Set<number>();
  const pending = new Set<WorkflowStep>(steps);

  let prevSize = -1;
  while (pending.size > 0 && pending.size !== prevSize) {
    prevSize = pending.size;

    for (const step of [...pending]) {
      if (!step.dependsOn || step.dependsOn.every((dep) => completedSteps.has(dep))) {
        completedSteps.add(step.stepNumber);
        pending.delete(step);
      }
    }
  }

  if (pending.size > 0) {
    throw new BadRequestError('Invalid workflow!');
  }
}

export function loadWorkflow(filePath: string) {
  const fileContent = fs.readFileSync(filePath, 'utf8');
  const workflowDef = yaml.load(fileContent) as WorkflowDefinition;

  // Validate Workflow
  validateWorkflow(workflowDef.steps);

  return workflowDef;
}
