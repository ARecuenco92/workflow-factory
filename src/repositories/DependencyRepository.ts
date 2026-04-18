import type { Repository } from 'typeorm';
import type { Dependency } from '../models/Dependency';

export class DependencyRepository {
  constructor(private dependencyRepository: Repository<Dependency>) {}

  resolveTaskDependencies(taskId: string) {
    return this.dependencyRepository.update(
      {
        requiredTask: { taskId }
      },
      {
        resolved: true
      }
    );
  }

  createMany(dependency: Dependency[]) {
    return this.dependencyRepository.save(dependency);
  }
}
