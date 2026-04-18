import { Workflow } from '../models/Workflow';
import { Task } from '../models/Task';
import { Dependency } from '../models/Dependency';
import { WorkflowStatus, TaskStatus } from './workflowDomain';
import type { TaskRepository } from '../repositories/TaskRepository';
import type { DependencyRepository } from '../repositories/DependencyRepository';
import type { WorkflowRepository } from '../repositories/WorkflowRepository';
import { loadWorkflow } from './workflowLoader';

export class WorkflowFactory {
  constructor(
    private workflowRepository: WorkflowRepository,
    private taskRepository: TaskRepository,
    private dependencyRepository: DependencyRepository
  ) {}

  /**
   * Creates a workflow by reading a YAML file and constructing the Workflow and Task entities.
   * @param filePath - Path to the YAML file.
   * @param clientId - Client identifier for the workflow.
   * @param geoJson - The geoJson data string for tasks (customize as needed).
   * @returns A promise that resolves to the created Workflow.
   */
  async createWorkflowFromYAML(filePath: string, clientId: string, geoJson: string): Promise<Workflow> {
    const workflowDef = loadWorkflow(filePath);
    const workflow = new Workflow();

    workflow.clientId = clientId;
    workflow.status = WorkflowStatus.Initial;

    const savedWorkflow = await this.workflowRepository.create(workflow);

    const tasks: Task[] = workflowDef.steps.map((step) => {
      const task = new Task();
      task.clientId = clientId;
      task.geoJson = geoJson;
      task.status = step.dependsOn?.length ? TaskStatus.Blocked : TaskStatus.Queued;
      task.taskType = step.taskType;
      task.stepNumber = step.stepNumber;
      task.workflow = savedWorkflow;
      return task;
    });

    const savedTasks = await this.taskRepository.createMany(tasks);

    await Promise.all(
      workflowDef.steps.map(async (step) => {
        const task = savedTasks.find((task) => task.stepNumber === step.stepNumber);
        if (task && step.dependsOn?.length) {
          const dependencies = step.dependsOn.flatMap((d) => savedTasks.filter((task) => task.stepNumber === d));

          await this.dependencyRepository.createMany(
            dependencies.map((d) => {
              const dependency = new Dependency();
              dependency.resolved = false;
              dependency.requiredTask = d;
              dependency.task = task;
              return dependency;
            })
          );
        }
      })
    );

    return savedWorkflow;
  }
}
