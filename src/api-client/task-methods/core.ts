/**
 * Core task operations
 */
import type {
  Agent,
  AgentRun,
  AppendRunLogsArgs,
  CreateSubtaskArgs,
  CreateTaskArgs,
  CreateTaskTemplateArgs,
  DeleteSharedContextArgs,
  DispatchTasksArgs,
  DispatchTasksResult,
  GetProjectInfoArgs,
  GetProjectTasksArgs,
  GetRunLogsArgs,
  GetRunLogsResult,
  GetSharedContextArgs,
  GetTaskByIdArgs,
  GetTaskEvidenceArgs,
  AckTaskOverrunArgs,
  GetTaskBudgetArgs,
  ListMyTasksArgs,
  ReportProgressArgs,
  ReportTaskBudgetArgs,
  RequestApprovalArgs,
  SearchTasksArgs,
  SetTaskDodArgs,
  TaskBudgetStatus,
  TaskEvidenceResult,
  UpdateTaskStatusArgs,
  HandoffTaskArgs,
  HandoffTaskResult,
  InstantiateTaskTemplateArgs,
  ListResult,
  ListReviewQueueArgs,
  ListTaskAssignmentsArgs,
  ListTaskEventsArgs,
  PostTaskEventArgs,
  Project,
  RegisterCapabilitiesArgs,
  ReviewQueueItem,
  RunLogEntry,
  SetSharedContextArgs,
  SharedContextEntry,
  SubmitTaskFeedbackArgs,
  Task,
  TaskAssignment,
  TaskEvent,
  TaskTemplate,
  UpdateTaskAssignmentArgs,
} from '../../types.js';
import type { MethodHelpers } from '../context.js';
import { logger } from '../../logger.js';

export async function getProjectTasksByName(helpers: MethodHelpers, args: GetProjectTasksArgs): Promise<any> {
  logger.info(`Getting tasks for project: ${args.project_name}`);

  return helpers.executeWithRetry(async () => {
    const projectResp = await helpers.client.get('projects', {
      params: { search: args.project_name, per_page: 100 },
    });
    const projectPayload: any = helpers.unwrapApiData<any>(projectResp.data);
    const projects: any[] = Array.isArray(projectPayload)
      ? projectPayload
      : (projectPayload?.items || projectPayload?.projects || []);
    const project = projects.find((item: any) => item?.name === args.project_name);
    if (!project) {
      throw new Error(`Project "${args.project_name}" not found`);
    }

    const statusFilter = args.status_filter || ['todo', 'in_progress', 'review'];
    const resp = await helpers.client.get('tasks', {
      params: helpers.compactParams({
        project_id: project.id,
        status: statusFilter.join(','),
        per_page: 200,
        sort_by: 'created_at',
        sort_order: 'asc',
      }),
    });
    const payload: any = helpers.unwrapApiData<any>(resp.data);
    const tasks: any[] = payload?.items || payload?.tasks || [];
    logger.info(`Found ${tasks.length} tasks for project: ${args.project_name}`);
    return {
      project_id: project.id,
      project_name: project.name,
      status_filter: statusFilter,
      total_tasks: tasks.length,
      tasks,
    };
  }, `getProjectTasksByName(${args.project_name})`);
}

export async function getTaskById(helpers: MethodHelpers, args: GetTaskByIdArgs): Promise<Task> {
  logger.info(`Getting task details for ID: ${args.task_id}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`tasks/${args.task_id}`);
    const task = helpers.unwrapApiData<Task>(response.data);
    logger.info(`Retrieved task: ${task.title}`);
    return task;
  }, `getTaskById(${args.task_id})`);
}

export async function submitTaskFeedback(helpers: MethodHelpers, args: SubmitTaskFeedbackArgs): Promise<any> {
  logger.info(`Submitting feedback for task ${args.task_id} in project ${args.project_name}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`tasks/${args.task_id}/feedback`, {
      project_name: args.project_name,
      feedback_content: args.feedback_content,
      status: args.status,
      ai_identifier: args.ai_identifier || 'MCP Client',
    });
    const result = helpers.unwrapApiData<any>(response.data);
    logger.info(`Successfully submitted feedback for task ${args.task_id}`);
    return result;
  }, `submitTaskFeedback(${args.task_id})`);
}

export async function createTask(helpers: MethodHelpers, args: CreateTaskArgs): Promise<Task> {
  logger.info(`Creating task "${args.title}" in project ${args.project_id}`);

  return helpers.executeWithRetry(async () => {
    const payload = helpers.compactParams({
      project_id: args.project_id,
      title: args.title,
      content: args.content,
      status: args.status || 'todo',
      priority: args.priority || 'medium',
      assignee: args.assignee,
      due_date: args.due_date,
      tags: args.tags,
      related_files: args.related_files,
      is_ai_task: args.is_ai_task !== undefined ? args.is_ai_task : true,
      ai_identifier: args.ai_identifier || 'MCP Client',
      token_budget: args.token_budget,
      time_budget_seconds: args.time_budget_seconds,
      budget_policy: args.budget_policy,
    });
    const response = await helpers.client.post('tasks', payload);
    const task = helpers.unwrapApiData<Task>(response.data);
    logger.info(`Successfully created task: ${task.title}`);
    return task;
  }, `createTask(${args.title})`);
}

export async function getProjectInfo(helpers: MethodHelpers, args: GetProjectInfoArgs): Promise<Project> {
  logger.info(`Getting project info for ${args.project_id ? `ID ${args.project_id}` : `name "${args.project_name}"`}`);

  if (!args.project_id && !args.project_name) {
    throw new Error('Either project_id or project_name must be provided');
  }

  return helpers.executeWithRetry(async () => {
    let projectId = args.project_id;
    if (!projectId) {
      const listResp = await helpers.client.get('projects', {
        params: { search: args.project_name, per_page: 100 },
      });
      const listPayload: any = helpers.unwrapApiData<any>(listResp.data);
      const projects: any[] = Array.isArray(listPayload)
        ? listPayload
        : (listPayload?.items || listPayload?.projects || []);
      const match = projects.find((item: any) => item?.name === args.project_name);
      if (!match) {
        throw new Error(`Project "${args.project_name}" not found`);
      }
      projectId = match.id;
    }
    const response = await helpers.client.get(`projects/${projectId}`);
    const project = helpers.unwrapApiData<Project>(response.data);
    logger.info(`Retrieved project info: ${project.name}`);
    return project;
  }, `getProjectInfo(${args.project_id ?? args.project_name})`);
}

export async function listReviewQueue(helpers: MethodHelpers, args: ListReviewQueueArgs): Promise<ListResult<ReviewQueueItem>> {
  logger.info('[API_CLIENT] Listing Agent review queue', args);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get('agents/review-queue', {
      params: helpers.compactParams({
        action: args.action,
        page: args.page,
        per_page: args.per_page,
      }),
    });

    return helpers.unwrapApiData<ListResult<ReviewQueueItem>>(response.data);
  }, 'listReviewQueue');
}

export async function listTaskAssignments(helpers: MethodHelpers, args: ListTaskAssignmentsArgs): Promise<ListResult<TaskAssignment>> {
  logger.info(`[API_CLIENT] Listing assignments for task ${args.task_id}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`agents/tasks/${args.task_id}/assignments`, {
      params: helpers.compactParams({
        state: args.state,
        page: args.page,
        per_page: args.per_page,
      }),
    });

    return helpers.unwrapApiData<ListResult<TaskAssignment>>(response.data);
  }, `listTaskAssignments(${args.task_id})`);
}

export async function listTaskEvents(helpers: MethodHelpers, args: ListTaskEventsArgs): Promise<ListResult<TaskEvent>> {
  logger.info(`[API_CLIENT] Listing collaboration events for task ${args.task_id}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`agents/tasks/${args.task_id}/events`, {
      params: helpers.compactParams({
        page: args.page,
        per_page: args.per_page,
      }),
    });

    return helpers.unwrapApiData<ListResult<TaskEvent>>(response.data);
  }, `listTaskEvents(${args.task_id})`);
}

export async function postTaskEvent(helpers: MethodHelpers, args: PostTaskEventArgs): Promise<TaskEvent> {
  logger.info(`[API_CLIENT] Posting collaboration event for task ${args.task_id}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`agents/tasks/${args.task_id}/events`, helpers.compactParams({
      event_type: args.event_type,
      content: args.content,
      agent_id: args.agent_id,
      to_agent_id: args.to_agent_id,
      payload: args.payload,
    }));

    return helpers.unwrapApiData<TaskEvent>(response.data);
  }, `postTaskEvent(${args.task_id})`);
}

export async function handoffTask(helpers: MethodHelpers, args: HandoffTaskArgs): Promise<HandoffTaskResult> {
  logger.info(`[API_CLIENT] Handing off task ${args.task_id} to agent ${args.to_agent_id}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`agents/tasks/${args.task_id}/handoff`, helpers.compactParams({
      to_agent_id: args.to_agent_id,
      from_assignment_id: args.from_assignment_id,
      lease_seconds: args.lease_seconds,
      reason: args.reason,
      notes: args.notes,
    }));

    return helpers.unwrapApiData<HandoffTaskResult>(response.data);
  }, `handoffTask(${args.task_id})`);
}

export async function dispatchTasks(helpers: MethodHelpers, args: DispatchTasksArgs): Promise<DispatchTasksResult> {
  logger.info(`[API_CLIENT] Coordinator ${args.agent_id} dispatching tasks`, {
    projectId: args.project_id,
    maxAssignments: args.max_assignments,
  });

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`agents/${args.agent_id}/dispatch`, helpers.compactParams({
      project_id: args.project_id,
      max_assignments: args.max_assignments,
      lease_seconds: args.lease_seconds,
      match_capabilities: args.match_capabilities,
      require_capability_match: args.require_capability_match,
      candidate_agent_ids: args.candidate_agent_ids,
      include_self: args.include_self,
    }));

    return helpers.unwrapApiData<DispatchTasksResult>(response.data);
  }, `dispatchTasks(${args.agent_id})`);
}

export async function createSubtask(helpers: MethodHelpers, args: CreateSubtaskArgs): Promise<any> {
  logger.info(`[API_CLIENT] Creating subtask under task ${args.task_id}`, {
    title: args.title,
  });

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`agents/tasks/${args.task_id}/subtasks`, helpers.compactParams({
      title: args.title,
      content: args.content,
      priority: args.priority,
      tags: args.tags,
      agent_id: args.agent_id,
    }));

    return helpers.unwrapApiData(response.data);
  }, `createSubtask(${args.task_id})`);
}

export async function updateTaskAssignment(helpers: MethodHelpers, args: UpdateTaskAssignmentArgs): Promise<{ assignment: TaskAssignment; run: AgentRun | null }> {
  logger.info(`[API_CLIENT] Updating assignment ${args.assignment_id} for task ${args.task_id}`, {
    state: args.state,
    progressRate: args.progress_rate,
  });

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.put(
      `agents/tasks/${args.task_id}/assignments/${args.assignment_id}`,
      helpers.compactParams({
        state: args.state,
        progress_rate: args.progress_rate,
        notes: args.notes,
        feedback_content: args.feedback_content,
        output_summary: args.output_summary,
        error: args.error,
        lease_seconds: args.lease_seconds,
        task_status: args.task_status,
        run_metadata: args.run_metadata,
      })
    );

    return helpers.unwrapApiData<{ assignment: TaskAssignment; run: AgentRun | null }>(response.data);
  }, `updateTaskAssignment(${args.assignment_id})`);
}

export async function getSharedContext(helpers: MethodHelpers, args: GetSharedContextArgs): Promise<SharedContextEntry[]> {
  logger.info(`[API_CLIENT] Getting shared context for task ${args.task_id}`, {
    key: args.key,
  });

  return helpers.executeWithRetry(async () => {
    const params = helpers.compactParams({ key: args.key });
    const response = await helpers.client.get(`agents/tasks/${args.task_id}/shared-context`, { params });

    return helpers.unwrapApiData<SharedContextEntry[]>(response.data);
  }, `getSharedContext(${args.task_id})`);
}

export async function setSharedContext(helpers: MethodHelpers, args: SetSharedContextArgs): Promise<SharedContextEntry> {
  logger.info(`[API_CLIENT] Setting shared context for task ${args.task_id}`, {
    key: args.key,
  });

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.put(`agents/tasks/${args.task_id}/shared-context`, helpers.compactParams({
      key: args.key,
      value: args.value,
      agent_id: args.agent_id,
    }));

    return helpers.unwrapApiData<SharedContextEntry>(response.data);
  }, `setSharedContext(${args.task_id})`);
}

export async function deleteSharedContext(helpers: MethodHelpers, args: DeleteSharedContextArgs): Promise<void> {
  logger.info(`[API_CLIENT] Deleting shared context entry ${args.entry_id} for task ${args.task_id}`);

  return helpers.executeWithRetry(async () => {
    await helpers.client.delete(`agents/tasks/${args.task_id}/shared-context/${args.entry_id}`);
  }, `deleteSharedContext(${args.entry_id})`);
}

export async function getRunLogs(helpers: MethodHelpers, args: GetRunLogsArgs): Promise<GetRunLogsResult> {
  logger.info(`[API_CLIENT] Getting run logs for run ${args.run_id}`, {
    sinceId: args.since_id,
    level: args.level,
  });

  return helpers.executeWithRetry(async () => {
    const params = helpers.compactParams({
      since_id: args.since_id,
      level: args.level,
      per_page: args.per_page,
    });
    const response = await helpers.client.get(`agents/runs/${args.run_id}/logs`, { params });

    return helpers.unwrapApiData<GetRunLogsResult>(response.data);
  }, `getRunLogs(${args.run_id})`);
}

export async function appendRunLogs(helpers: MethodHelpers, args: AppendRunLogsArgs): Promise<RunLogEntry[]> {
  logger.info(`[API_CLIENT] Appending ${args.entries.length} log entries to run ${args.run_id}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`agents/runs/${args.run_id}/logs`, {
      entries: args.entries,
    });

    return helpers.unwrapApiData<RunLogEntry[]>(response.data);
  }, `appendRunLogs(${args.run_id})`);
}

export async function listTaskTemplates(helpers: MethodHelpers): Promise<TaskTemplate[]> {
  logger.info('[API_CLIENT] Listing task templates');

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get('agents/task-templates');
    return helpers.unwrapApiData<TaskTemplate[]>(response.data);
  }, 'listTaskTemplates');
}

export async function createTaskTemplate(helpers: MethodHelpers, args: CreateTaskTemplateArgs): Promise<TaskTemplate> {
  logger.info(`[API_CLIENT] Creating task template "${args.name}"`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post('agents/task-templates', helpers.compactParams({
      name: args.name,
      description: args.description,
      title_template: args.title_template,
      content_template: args.content_template,
      priority: args.priority,
      tags: args.tags,
      is_ai_task: args.is_ai_task,
      capabilities: args.capabilities,
    }));

    return helpers.unwrapApiData<TaskTemplate>(response.data);
  }, `createTaskTemplate(${args.name})`);
}

export async function instantiateTaskTemplate(helpers: MethodHelpers, args: InstantiateTaskTemplateArgs): Promise<any> {
  logger.info(`[API_CLIENT] Instantiating template ${args.template_id} into project ${args.project_id}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`agents/task-templates/${args.template_id}/instantiate`, helpers.compactParams({
      project_id: args.project_id,
      title: args.title,
      content: args.content,
    }));

    return helpers.unwrapApiData(response.data);
  }, `instantiateTaskTemplate(${args.template_id})`);
}

export async function registerCapabilities(helpers: MethodHelpers, args: RegisterCapabilitiesArgs): Promise<Agent> {
  logger.info(`[API_CLIENT] Registering capabilities for agent ${args.agent_id}`, {
    capabilities: args.capabilities,
    mode: args.mode,
  });

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.put(`agents/${args.agent_id}`, helpers.compactParams({
      capabilities: args.capabilities,
      _capability_mode: args.mode || 'merge',
    }));
    return helpers.unwrapApiData<Agent>(response.data);
  }, `registerCapabilities(${args.agent_id})`);
}

export async function testConnection(helpers: MethodHelpers): Promise<boolean> {
  try {
    logger.info('Testing connection to Todo API...');
    const response = await helpers.client.get('/health');
    logger.info('Connection test successful');
    return true;
  } catch (error) {
    logger.error('Connection test failed:', error);
    return false;
  }
}

export async function getTaskEvidence(helpers: MethodHelpers, args: GetTaskEvidenceArgs): Promise<TaskEvidenceResult> {
  logger.info(`Getting task evidence for ID: ${args.task_id}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`tasks/${args.task_id}/evidence`);
    const result: any = helpers.unwrapApiData<any>(response.data) || {};
    logger.info(`Retrieved ${result.evidence?.length || 0} evidence items for task ${args.task_id}`);
    return {
      task_id: args.task_id,
      task_status: result.task_status,
      dod: result.dod || [],
      evidence: result.evidence || [],
    };
  }, `getTaskEvidence(${args.task_id})`);
}

export async function setTaskDod(helpers: MethodHelpers, args: SetTaskDodArgs): Promise<any> {
  logger.info(`Setting DoD for task ${args.task_id} (${args.dod.length} criteria)`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.put(`tasks/${args.task_id}`, {
      dod: args.dod,
    });
    const result = helpers.unwrapApiData<any>(response.data);
    logger.info(`DoD updated for task ${args.task_id}`);
    return result;
  }, `setTaskDod(${args.task_id})`);
}

export async function getTaskBudget(helpers: MethodHelpers, args: GetTaskBudgetArgs): Promise<TaskBudgetStatus> {
  logger.info(`Getting task budget for ID: ${args.task_id}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`tasks/${args.task_id}/budget`);
    const result = helpers.unwrapApiData<TaskBudgetStatus>(response.data);
    return { ...(result as any), task_id: args.task_id };
  }, `getTaskBudget(${args.task_id})`);
}

export async function reportTaskBudget(helpers: MethodHelpers, args: ReportTaskBudgetArgs): Promise<TaskBudgetStatus> {
  logger.info(`Reporting budget for task ${args.task_id}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`tasks/${args.task_id}/budget-report`, {
      tokens_used: args.tokens_used,
      seconds_used: args.seconds_used,
      ...(args.cost_usd !== undefined && { cost_usd: args.cost_usd }),
      ...(args.turns_used !== undefined && { turns_used: args.turns_used }),
      ...(args.note && { note: args.note }),
    });
    return helpers.unwrapApiData<TaskBudgetStatus>(response.data);
  }, `reportTaskBudget(${args.task_id})`);
}

export async function ackTaskOverrun(helpers: MethodHelpers, args: AckTaskOverrunArgs): Promise<any> {
  logger.info(`Acknowledging budget overrun for task ${args.task_id}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`tasks/${args.task_id}/budget/ack-overrun`, {
      ...(args.note && { note: args.note }),
    });
    return helpers.unwrapApiData<any>(response.data);
  }, `ackTaskOverrun(${args.task_id})`);
}

export async function listMyTasks(helpers: MethodHelpers, args: ListMyTasksArgs = {}): Promise<any> {
  logger.info('Listing my tasks');

  return helpers.executeWithRetry(async () => {
    const statusFilter = args.status_filter || ['todo', 'in_progress', 'review'];
    const response = await helpers.client.get('tasks/mine', {
      params: helpers.compactParams({
        status_filter: statusFilter.join(','),
        project_id: args.project_id,
        limit: args.limit ?? 50,
      }),
    });
    const payload: any = helpers.unwrapApiData<any>(response.data);
    const tasks: any[] = payload?.items || payload?.tasks || [];
    logger.info(`Retrieved ${tasks.length} tasks`);
    return {
      total_tasks: tasks.length,
      status_filter: statusFilter,
      tasks,
    };
  }, 'listMyTasks()');
}

export async function searchTasks(helpers: MethodHelpers, args: SearchTasksArgs): Promise<any> {
  logger.info(`Searching tasks: ${args.keyword}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get('tasks/search', {
      params: helpers.compactParams({
        keyword: args.keyword,
        project_id: args.project_id,
        status: args.status,
        limit: args.limit ?? 50,
      }),
    });
    const payload: any = helpers.unwrapApiData<any>(response.data);
    const tasks: any[] = payload?.items || payload?.tasks || [];
    logger.info(`Found ${tasks.length} tasks for keyword "${args.keyword}"`);
    return {
      keyword: args.keyword,
      total_tasks: tasks.length,
      tasks,
    };
  }, `searchTasks(${args.keyword})`);
}

export async function updateTaskStatus(helpers: MethodHelpers, args: UpdateTaskStatusArgs): Promise<any> {
  logger.info(`Updating task ${args.task_id} status to ${args.status}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.put(`tasks/${args.task_id}`, {
      status: args.status,
      ...(args.expected_revision !== undefined && { expected_revision: args.expected_revision }),
    });
    const result = helpers.unwrapApiData<any>(response.data);
    logger.info(`Task ${args.task_id} status updated to ${args.status}`);
    return result;
  }, `updateTaskStatus(${args.task_id})`);
}

export async function reportProgress(helpers: MethodHelpers, args: ReportProgressArgs): Promise<any> {
  logger.info(`Reporting progress for task ${args.task_id}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`tasks/${args.task_id}/progress`, {
      content: args.content,
      ...(args.content_type && { content_type: args.content_type }),
    });
    const result = helpers.unwrapApiData<any>(response.data);
    logger.info(`Progress log ${result.log_id} appended to task ${args.task_id}`);
    return result;
  }, `reportProgress(${args.task_id})`);
}

export async function requestApproval(helpers: MethodHelpers, args: RequestApprovalArgs): Promise<any> {
  logger.info(`Requesting approval for task ${args.task_id}`);

  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`tasks/${args.task_id}/approval-request`, {
      question: args.question,
      ...(args.interaction_type && { interaction_type: args.interaction_type }),
      ...(args.sensitivity_level && { sensitivity_level: args.sensitivity_level }),
      ...(args.options && { options: args.options }),
    });
    const result = helpers.unwrapApiData<any>(response.data);
    logger.info(`Approval request ${result.interaction_id} created (${result.status})`);
    return result;
  }, `requestApproval(${args.task_id})`);
}

