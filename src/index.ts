import 'reflect-metadata';
import { taskWorker } from './workers/taskWorker';
import { AppDataSource } from './data-source';
import { createApp } from './app';

AppDataSource.initialize()
  .then((dataSource) => {
    const { app, taskRunner, taskRepository } = createApp(dataSource);

    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    taskWorker(taskRunner, taskRepository);

    app.listen(3000, () => {
      console.log('Server is running at http://localhost:3000');
    });
  })
  .catch((error) => console.log(error));
