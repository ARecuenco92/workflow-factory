import type { Job } from './Job';
import { DataAnalysisJob } from './DataAnalysisJob';
import { EmailNotificationJob } from './EmailNotificationJob';
import { PolygonAreaJob } from './PolygonAreaJob';
import { ReportGenerationJob } from './ReportGenerationJob';
import { UnprocessableEntityError } from '../utils/error';

const jobMap: Record<string, () => Job> = {
  analysis: () => new DataAnalysisJob(),
  notification: () => new EmailNotificationJob(),
  polygonArea: () => new PolygonAreaJob(),
  report: () => new ReportGenerationJob()
};

export function getJobForTaskType(taskType: string): Job {
  const jobFactory = jobMap[taskType];
  if (!jobFactory) {
    throw new UnprocessableEntityError(`No job found for task type: ${taskType}`);
  }
  return jobFactory();
}
