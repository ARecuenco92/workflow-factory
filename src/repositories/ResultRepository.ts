import type { Repository } from 'typeorm';
import { In } from 'typeorm';
import type { Result } from '../models/Result';

export class ResultRepository {
  constructor(private resultRepository: Repository<Result>) {}

  findByIds(resultIds: string[]) {
    return this.resultRepository.find({
      where: { resultId: In(resultIds) }
    });
  }

  create(result: Result) {
    return this.resultRepository.save(result);
  }
}
