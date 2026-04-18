import type { Repository } from 'typeorm';
import type { Workflow } from '../models/Workflow';

export class WorkflowRepository {
  constructor(private workflowRepository: Repository<Workflow>) {}

  findById(workflowId: string) {
    return this.workflowRepository.findOne({
      where: { workflowId },
      relations: ['tasks']
    });
  }

  create(workflow: Workflow) {
    return this.workflowRepository.save(workflow);
  }

  update(workflowId: string, workflow: Workflow) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { tasks, ...workflowWithoutTasks } = workflow;
    return this.workflowRepository.update({ workflowId }, workflowWithoutTasks);
  }
}
