

# Backend Coding Challenge

## Solution
You could find the documentation of the **[Solution](README.md#solution)** adter the coding challenge description

## Getting Started

This repository demonstrates a backend architecture that handles asynchronous tasks, workflows, and job execution using TypeScript, Express.js, and TypeORM. The project showcases how to:

- Define and manage entities such as `Task` and `Workflow`.
- Use a `WorkflowFactory` to create workflows from YAML configurations.
- Implement a `TaskRunner` that executes jobs associated with tasks and manages task and workflow states.
- Run tasks asynchronously using a background worker.

## Key Features

1. **Entity Modeling with TypeORM**

   - **Task Entity:** Represents an individual unit of work with attributes like `taskType`, `status`, `progress`, and references to a `Workflow`.
   - **Workflow Entity:** Groups multiple tasks into a defined sequence or steps, allowing complex multi-step processes.

2. **Workflow Creation from YAML**

   - Use `WorkflowFactory` to load workflow definitions from a YAML file.
   - Dynamically create workflows and tasks without code changes by updating YAML files.

3. **Asynchronous Task Execution**

   - A background worker (`taskWorker`) continuously polls for `queued` tasks.
   - The `TaskRunner` runs the appropriate job based on a task’s `taskType`.

4. **Robust Status Management**

   - `TaskRunner` updates the status of tasks (from `queued` to `in_progress`, `completed`, or `failed`).
   - Workflow status is evaluated after each task completes, ensuring you know when the entire workflow is `completed` or `failed`.

5. **Dependency Injection and Decoupling**
   - `TaskRunner` takes in only the `Task` and determines the correct job internally.
   - `TaskRunner` handles task state transitions, leaving the background worker clean and focused on orchestration.

## Project Structure

```
src
├─ models/
│   ├─ world_data.json  # Contains world data for analysis
│
├─ models/
│   ├─ Result.ts        # Defines the Result entity
│   ├─ Task.ts          # Defines the Task entity
│   ├─ Workflow.ts      # Defines the Workflow entity
│
├─ jobs/
│   ├─ Job.ts           # Job interface
│   ├─ JobFactory.ts    # getJobForTaskType function for mapping taskType to a Job
│   ├─ TaskRunner.ts    # Handles job execution & task/workflow state transitions
│   ├─ DataAnalysisJob.ts (example)
│   ├─ EmailNotificationJob.ts (example)
│
├─ workflows/
│   ├─ WorkflowFactory.ts  # Creates workflows & tasks from a YAML definition
│
├─ workers/
│   ├─ taskWorker.ts    # Background worker that fetches queued tasks & runs them
│
├─ routes/
│   ├─ analysisRoutes.ts # POST /analysis endpoint to create workflows
│
├─ data-source.ts       # TypeORM DataSource configuration
└─ index.ts             # Express.js server initialization & starting the worker
```

## Getting Started

### Prerequisites

- Node.js (LTS recommended)
- npm or yarn
- SQLite or another supported database

### Installation

1. **Clone the repository:**

   ```bash
   git clone https://github.com/yourusername/backend-coding-challenge.git
   cd backend-coding-challenge
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Configure TypeORM:**

   - Edit `data-source.ts` to ensure the `entities` array includes `Task` and `Workflow` entities.
   - Confirm database settings (e.g. SQLite file path).

4. **Create or Update the Workflow YAML:**
   - Place a YAML file (e.g. `example_workflow.yml`) in a `workflows/` directory.
   - Define steps, for example:
     ```yaml
     name: "example_workflow"
     steps:
       - taskType: "analysis"
         stepNumber: 1
       - taskType: "notification"
         stepNumber: 2
     ```

### Running the Application

1. **Compile TypeScript (optional if using `ts-node`):**

   ```bash
   npx tsc
   ```

2. **Start the server:**

   ```bash
   npm start
   ```

   If using `ts-node`, this will start the Express.js server and the background worker after database initialization.

3. **Create a Workflow (e.g. via `/analysis`):**

   ```bash
   curl -X POST http://localhost:3000/analysis \
   -H "Content-Type: application/json" \
   -d '{
    "clientId": "client123",
    "geoJson": {
        "type": "Polygon",
        "coordinates": [
            [
                [
                    -63.624885020050996,
                    -10.311050368263523
                ],
                [
                    -63.624885020050996,
                    -10.367865108370523
                ],
                [
                    -63.61278302732815,
                    -10.367865108370523
                ],
                [
                    -63.61278302732815,
                    -10.311050368263523
                ],
                [
                    -63.624885020050996,
                    -10.311050368263523
                ]
            ]
        ]
    }
    }'
   ```

   This will read the configured workflow YAML, create a workflow and tasks, and queue them for processing.

4. **Check Logs:**
   - The worker picks up tasks from `queued` state.
   - `TaskRunner` runs the corresponding job (e.g., data analysis, email notification) and updates states.
   - Once tasks are done, the workflow is marked as `completed`.

### **Coding Challenge Tasks for the Interviewee**

The following tasks must be completed to enhance the backend system:

---

### **1. Add a New Job to Calculate Polygon Area**

**Objective:**  
Create a new job class to calculate the area of a polygon from the GeoJSON provided in the task.

#### **Steps:**

1. Create a new job file `PolygonAreaJob.ts` in the `src/jobs/` directory.
2. Implement the `Job` interface in this new class.
3. Use `@turf/area` to calculate the polygon area from the `geoJson` field in the task.
4. Save the result in the `output` field of the task.

#### **Requirements:**

- The `output` should include the calculated area in square meters.
- Ensure that the job handles invalid GeoJSON gracefully and marks the task as failed.

---

### **2. Add a Job to Generate a Report**

**Objective:**  
Create a new job class to generate a report by aggregating the outputs of multiple tasks in the workflow.

#### **Steps:**

1. Create a new job file `ReportGenerationJob.ts` in the `src/jobs/` directory.
2. Implement the `Job` interface in this new class.
3. Aggregate outputs from all preceding tasks in the workflow into a JSON report. For example:
   ```json
   {
     "workflowId": "<workflow-id>",
     "tasks": [
       { "taskId": "<task-1-id>", "type": "polygonArea", "output": "<area>" },
       {
         "taskId": "<task-2-id>",
         "type": "dataAnalysis",
         "output": "<analysis result>"
       }
     ],
     "finalReport": "Aggregated data and results"
   }
   ```
4. Save the report as the `output` of the `ReportGenerationJob`.

#### **Requirements:**

- Ensure the job runs only after all preceding tasks are complete.
- Handle cases where tasks fail, and include error information in the report.

---

### **3. Support Interdependent Tasks in Workflows**

**Objective:**  
Modify the system to support workflows with tasks that depend on the outputs of earlier tasks.

#### **Steps:**

1. Update the `Task` entity to include a `dependency` field that references another task
2. Modify the `TaskRunner` to wait for dependent tasks to complete and pass their outputs as inputs to the current task.
3. Extend the workflow YAML format to specify task dependencies (e.g., `dependsOn`).
4. Update the `WorkflowFactory` to parse dependencies and create tasks accordingly.

#### **Requirements:**

- Ensure dependent tasks do not execute until their dependencies are completed.
- Test workflows where tasks are chained through dependencies.

---

### **4. Ensure Final Workflow Results Are Properly Saved**

**Objective:**  
Save the aggregated results of all tasks in the workflow as the `finalResult` field of the `Workflow` entity.

#### **Steps:**

1. Modify the `Workflow` entity to include a `finalResult` field:
2. Aggregate the outputs of all tasks in the workflow after the last task completes.
3. Save the aggregated results in the `finalResult` field.

#### **Requirements:**

- The `finalResult` must include outputs from all completed tasks.
- Handle cases where tasks fail, and include failure information in the final result.

---

### **5. Create an Endpoint for Getting Workflow Status**

**Objective:**  
Implement an API endpoint to retrieve the current status of a workflow.

#### **Endpoint Specification:**

- **URL:** `/workflows/:id/status`
- **Method:** `GET`
- **Response Example:**
  ```json
  {
    "workflowId": "3433c76d-f226-4c91-afb5-7dfc7accab24",
    "status": "in_progress",
    "completedTasks": 3,
    "totalTasks": 5
  }
  ```

#### **Requirements:**

- Include the number of completed tasks and the total number of tasks in the workflow.
- Return a `404` response if the workflow ID does not exist.

---

### **6. Create an Endpoint for Retrieving Workflow Results**

**Objective:**  
Implement an API endpoint to retrieve the final results of a completed workflow.

#### **Endpoint Specification:**

- **URL:** `/workflows/:id/results`
- **Method:** `GET`
- **Response Example:**
  ```json
  {
    "workflowId": "3433c76d-f226-4c91-afb5-7dfc7accab24",
    "status": "completed",
    "finalResult": "Aggregated workflow results go here"
  }
  ```

#### **Requirements:**

- Return the `finalResult` field of the workflow if it is completed.
- Return a `404` response if the workflow ID does not exist.
- Return a `400` response if the workflow is not yet completed.

---

### **Deliverables**

- **Code Implementation:**

  - New jobs: `PolygonAreaJob` and `ReportGenerationJob`.
  - Enhanced workflow support for interdependent tasks.
  - Workflow final results aggregation.
  - New API endpoints for workflow status and results.

- **Documentation:**
  - Update the README file to include instructions for testing the new features.
  - Document the API endpoints with request and response examples.

---

## Solution

### Design decisions

#### 1. Dependency tracking via a `Dependency` table

Task dependencies are stored as a separate `Dependency` entity instead of a serialized array on `Task`. This allows the system to track resolution state per dependency (`resolved: boolean`) and unblock downstream tasks with a single `UPDATE` query when a task completes, without having to load and deserialize dependency lists for every affected task.

#### 2. Workflow definition validation

The workflow definition is validated before any entity is persisted. The goal is to reject definitions that cannot be executed correctly — references to non-existent steps or dependency cycles that would leave tasks permanently blocked.

This is especially relevant because dependencies are expressed through `stepNumber` references in the YAML file, which makes cycles easy to introduce by mistake. Catching them early keeps execution logic simpler and avoids creating invalid state in the database.

#### 3. Workflow domain layer

Workflow and task statuses are computed through pure functions in `workflowDomain.ts`. These functions have no side effects or infrastructure dependencies, which makes them easy to test without any mocks.

A workflow is considered settled when all its tasks have reached a terminal status — `completed`, `failed`, or `blocked`. A blocked task is treated as a failure: if a task is still blocked at the end of execution, it means its dependencies did not complete successfully and the workflow cannot move forward.

`workflowLoader.ts` handles reading and validating YAML definitions. Keeping it separate from the domain means the domain layer has no filesystem or library dependencies, which also keeps the two test suites clean and independent.

#### 4. Dependency injection

All classes receive their dependencies through the constructor. This keeps the wiring explicit and centralised in `app.ts`, and makes it possible to test each class in isolation without touching the database or the filesystem.

#### 5. Error handling

Errors are propagated to a single Express error-handling middleware registered in `app.ts`, rather than being caught and handled individually in each route. Routes call `next(error)` and the middleware maps `ApplicationError` subclasses to their HTTP status codes.

The error hierarchy is:
- `NotFoundError` — 404, used when a workflow ID does not exist
- `BadRequestError` — 400, used when the workflow has not completed yet
- `UnprocessableEntityError` — 422, used for unknown task types and validation errors

#### 6. Code linting and formatting

ESLint is configured for static analysis and Prettier for formatting. Both are integrated into the development workflow via `npm run lint` and `npm run format`.

---

### Endpoints

#### `GET /workflows/:id/status`

Returns the current status of a workflow and a summary of task execution progress.

**Behavior:**
- Returns `200` when the workflow exists.
- Returns `404` when the workflow ID does not exist.
- Returns `500` on internal server error.

**Response:**
```json
{
  "workflowId": "3433c76d-f226-4c91-afb5-7dfc7accab24",
  "status": "in_progress",
  "summary": {
    "totalTasks": 4,
    "completedTasks": 2,
    "failedTasks": 0,
    "blockedTasks": 0
  }
}
```

**Note**: The challenge defines a flat response with `completedTasks` and `totalTasks` at the root. I chose to nest them under `summary` to leave room for additional top-level fields without breaking the response shape, and added `failedTasks` and `blockedTasks` because they are useful for diagnosing stuck workflows.

---

#### `GET /workflows/:id/results`

Returns the aggregated final result of a workflow once execution has settled.

**Behavior:**
- Returns `200` when the workflow exists and has reached a terminal state.
- Returns `400` when the workflow exists but is not completed yet.
- Returns `404` when the workflow ID does not exist.
- Returns `500` on internal server error.

**Note**: Returning a `400` here is not ideal — the request is syntactically valid, so `Bad Request` is not quite accurate. A `409 Conflict` fits better because the resource is not in the expected state, although `422 Unprocessable Content` could also work depending on conventions. The current implementation follows the spec, but this is worth revisiting.

**Response:**
```json
{
  "workflowId": "3433c76d-f226-4c91-afb5-7dfc7accab24",
  "status": "completed",
  "finalResult": {
    "summary": {
      "totalTasks": 4,
      "completedTasks": 4,
      "failedTasks": 0,
      "blockedTasks": 0
    },
    "taskResults": [
      { "taskType": "analysis",     "stepNumber": 1, "status": "completed", "output": "Brazil"   },
      { "taskType": "notification", "stepNumber": 2, "status": "completed", "output": {}         },
      { "taskType": "polygonArea",  "stepNumber": 3, "status": "completed", "output": 12345.67   },
      { "taskType": "report",       "stepNumber": 4, "status": "completed", "output": { "taskId": "...", "workflowReport": [] } }
    ]
  }
}
```

---

### How to test the solution

#### Unit and integration tests

```bash
npm run test:unit          # unit tests only
npm run test:integration   # integration tests only
npm run test:all           # full suite
npm run test:coverage      # full suite with coverage report
```

#### Manual testing

Start the server:

```bash
npm start
```

The server starts at `http://localhost:3000`. The background worker starts automatically after the database initialises.

Create a workflow:

```bash
curl -X POST http://localhost:3000/analysis \
  -H "Content-Type: application/json" \
  -d '{
    "clientId": "client-123",
    "geoJson": {
      "type": "Feature",
      "geometry": {
        "type": "Polygon",
        "coordinates": [[
          [-63.624885020050996, -10.311050368263523],
          [-63.624885020050996, -10.367865108370523],
          [-63.612783027328150, -10.367865108370523],
          [-63.612783027328150, -10.311050368263523],
          [-63.624885020050996, -10.311050368263523]
        ]]
      },
      "properties": {}
    }
  }'
```

The response includes the `workflowId`. Keep it — you will need it for the next requests.

Poll the status:

```bash
curl http://localhost:3000/workflows/<workflowId>/status
```

Retrieve the final result:

```bash
curl http://localhost:3000/workflows/<workflowId>/results
```

Returns `400` if the workflow is not completed yet, `200` with the full aggregated result once it has.

---

### Future work

#### 1. Database transactions

The current implementation performs multiple sequential writes without wrapping them in a transaction. For example, `markCompleted` saves a `Result` and then updates the `Task` in two separate queries — if the process crashes between them, the database ends up in an inconsistent state.

All multi-step write operations should be wrapped in database transactions to guarantee atomicity.

#### 2. Input validation

The `POST /analysis` endpoint accepts arbitrary JSON without schema validation. The controller should validate `clientId` and `geoJson` before passing anything to the workflow creation logic. Adding proper schema validation would:
- Improve API reliability
- Prevent malformed data from reaching deeper layers
- Make errors clearer for API consumers

#### 3. Structured logging and observability

Log statements currently use console.log and console.error. Replacing them with a structured logger would give log levels, structured JSON output, and the ability to attach a correlation ID to every log line that belongs to the same workflow execution. In summary, this would make debugging and monitoring much easier in production environments.

#### 4. OpenAPI definition

An OpenAPI definition has been drafted and is available at [`api-definition.yml`](api-definition.yml).

#### 5. Workflow cancellation

There is no way to cancel a workflow once it has been created. Adding a `cancelled` status and a `POST /workflows/:id/cancel` or `DELETE /workflows/:id` endpoint would let callers abort workflows that are no longer needed.

#### 6. Concurrent task execution

The worker processes one task at a time. Tasks with no dependencies between them could run in parallel, which would reduce total execution time. Doing this safely would require a worker pool and a database that supports concurrent writes.

#### 7. Repository abstraction

Defining an interface per repository would decouple the codebase from TypeORM and make it straightforward to swap the persistence layer or use in-memory implementations in tests.

#### 8. Authorization

Any caller can currently query or retrieve results for any workflow. Adding an authorization would ensure clients can only access their own workflows.
