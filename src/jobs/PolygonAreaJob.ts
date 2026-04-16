import type { Job } from './Job';
import type { Task } from '../models/Task';
import area from '@turf/area';
import type { Feature, Polygon } from 'geojson';

export class PolygonAreaJob implements Job {
  async run(task: Task): Promise<number> {
    console.log(`Calculating area of a polygon for task ${task.taskId}...`);

    try {
      const inputGeometry: Feature<Polygon> = JSON.parse(task.geoJson);

      const polygonArea = area(inputGeometry);
      console.log(`The polygon area is ${polygonArea.toFixed(2)}`);
      return polygonArea;
    } catch {
      throw new Error('Error calculating the area!')!;
    }
  }
}
