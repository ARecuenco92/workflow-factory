import type { Repository } from 'typeorm';
import type { Task } from '../models/Task';
import { TaskStatus } from '../workflows/workflowDomain';
import { Dependency } from '../models/Dependency';
import { Result } from '../models/Result';

export interface TaskInputRow {
  taskId: string;
  taskType: string;
  taskStatus: string;
  stepNumber: number;
  resultId: string;
  resultOutput: string | null;
}

export class TaskRepository {
  constructor(private taskRepository: Repository<Task>) {}

  findOne() {
    return this.taskRepository.findOne({
      where: { status: TaskStatus.Queued },
      relations: ['workflow'] // Ensure workflow is loaded
    });
  }

  async unblockTasks(): Promise<Task[]> {
    const unblockedTasks = await this.taskRepository
      .createQueryBuilder('task')
      .where('task.status = :status', { status: TaskStatus.Blocked })
      .andWhere((qb) => {
        const subQuery = qb
          .subQuery()
          .select('unfinishedDep.taskId')
          .from(Dependency, 'unfinishedDep')
          .where('unfinishedDep.taskId = task.taskId')
          .andWhere('unfinishedDep.resolved = :resolved', { resolved: false })
          .getQuery();

        return `task.taskId NOT IN ${subQuery}`;
      })
      .getMany();

    return this.taskRepository.save(
      unblockedTasks.map((t) => {
        t.status = TaskStatus.Queued;
        return t;
      })
    );
  }

  createMany(task: Task[]) {
    return this.taskRepository.save(task);
  }

  update(taskId: string, task: Partial<Task>) {
    return this.taskRepository.update({ taskId }, task);
  }

  getTaskInputRows({ taskId }: Task) {
    return this.taskRepository
      .createQueryBuilder('task')
      .innerJoin(Dependency, 'dep', 'dep.requiredTaskId = task.taskId')
      .innerJoin(Result, 'result', 'result.taskId = task.taskId')
      .select([
        'task.taskId AS taskId',
        'task.taskType AS taskType',
        'task.status AS taskStatus',
        'task.stepNumber AS stepNumber',
        'result.resultId AS resultId',
        'result.data AS resultOutput'
      ])
      .where('dep.taskId = :taskId', { taskId })
      .getRawMany<TaskInputRow>();
  }
}
