/**
 * Todo for AI MCP Server Types
 */

export interface TodoConfig {
  apiBaseUrl: string;
  apiTimeout: number;
  apiToken?: string;
  logLevel: 'debug' | 'info' | 'warn' | 'error';

  // Transport configuration
  transport: 'stdio' | 'http' | 'auto';

  // HTTP transport configuration
  httpPort: number;
  httpHost: string;
  sessionTimeout: number;
  enableDnsRebindingProtection: boolean;
  allowedOrigins: string[];
  maxConnections: number;
}

// Session management types
export interface SessionInfo {
  id: string;
  createdAt: Date;
  lastActivity: Date;
  isActive: boolean;
  clientInfo?: {
    userAgent?: string;
    origin?: string;
    ip?: string;
  };
}

export interface SessionManager {
  createSession(): string;
  getSession(sessionId: string): SessionInfo | null;
  updateActivity(sessionId: string): void;
  removeSession(sessionId: string): void;
  cleanupExpiredSessions(): void;
  getActiveSessions(): SessionInfo[];
}

// HTTP transport types
export interface HttpTransportConfig {
  port: number;
  host: string;
  sessionTimeout: number;
  enableDnsRebindingProtection: boolean;
  allowedOrigins: string[];
  maxConnections: number;
}

export interface Project {
  id: number;
  name: string;
  description?: string;
  status: 'active' | 'archived';
  color?: string;
  github_url?: string;
  project_context?: string;
  created_at: string;
  updated_at: string;
  last_activity_at?: string;
  created_by: string;
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  completion_rate: number;
  statistics?: {
    total_tasks: number;
    todo_tasks: number;
    in_progress_tasks: number;
    review_tasks: number;
    done_tasks: number;
    cancelled_tasks: number;
    completion_rate: number;
  };
  recent_tasks?: Array<{
    id: number;
    title: string;
    status: string;
    priority: string;
    updated_at: string;
  }>;
}

export interface Task {
  id: number; // Note: This is bigint in database but JavaScript number can handle up to 2^53-1
  project_id: number;
  title: string;
  description?: string;
  content?: string;
  status: 'todo' | 'in_progress' | 'review' | 'done' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignee?: string;
  due_date?: string;
  estimated_hours?: number;
  tags?: string[];
  related_files?: string[];
  is_ai_task: boolean;
  feedback_content?: string;
  feedback_at?: string;
  created_at: string;
  updated_at: string;
  created_by: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  timestamp: string;
  path: string;
  pagination?: {
    page: number;
    per_page: number;
    total: number;
    pages: number;
    has_prev: boolean;
    has_next: boolean;
    prev_num: number | null;
    next_num: number | null;
  };
}

export interface ApiError {
  success: false;
  error: {
    message: string;
    status_code: number;
    timestamp: string;
    path: string;
    code?: string;
    details?: any;
  };
}

export interface GetProjectTasksArgs {
  project_name: string;
  status_filter?: ('todo' | 'in_progress' | 'review')[];
}

export interface GetTaskByIdArgs {
  task_id: number;
}

export interface GetTaskEvidenceArgs {
  task_id: number;
}

export interface TaskDodCriterion {
  type: 'test' | 'build' | 'lint' | 'command' | 'pr' | 'manual';
  value: string;
}

export interface SetTaskDodArgs {
  task_id: number;
  dod: TaskDodCriterion[];
}

export interface TaskEvidenceItem {
  id: number;
  evidence_type: 'test' | 'build' | 'lint' | 'command' | 'pr' | 'manual';
  status: 'passed' | 'failed' | 'unknown';
  summary?: string | null;
  url?: string | null;
  attempt_id?: string | null;
  created_at?: string | null;
}

export interface TaskEvidenceResult {
  task_id: number;
  task_status?: string | null;
  dod: TaskDodCriterion[];
  evidence: TaskEvidenceItem[];
}

/** 任务级预算视图（与平台 get_task_budget / budget-report 返回同构） */
export interface TaskBudgetStatus {
  task_id?: number;
  has_budget: boolean;
  token_budget?: number | null;
  time_budget_seconds?: number | null;
  on_overrun?: 'report' | 'stop' | 'ask';
  on_underflow?: 'report' | 'ask';
  note?: string | null;
  used: { tokens: number; seconds: number; cost_usd?: number; turns?: number };
  remaining: {
    tokens: number | null;
    seconds: number | null;
    cost_usd?: number | null;
    turns?: number | null;
  };
  usage_ratio?: {
    tokens: number | null;
    seconds: number | null;
    cost_usd?: number | null;
    turns?: number | null;
  };
  overrun: boolean;
  overrun_tokens: number;
  overrun_seconds: number;
  overrun_dimensions?: string[];
  underflow?: boolean;
  underflow_dimensions?: string[];
  /** 强制等级：metered > enforced > observed > unverified（不会静默降级） */
  enforcement?: 'metered' | 'enforced' | 'observed' | 'unverified';
  enforcement_requested?: string | null;
  degraded?: boolean;
  degraded_reason?: string | null;
  limits?: Record<string, { max: number | null; min?: number | null; source?: string | null }>;
}

export interface GetTaskBudgetArgs {
  task_id: number;
}

export interface ReportTaskBudgetArgs {
  task_id: number;
  tokens_used?: number;
  seconds_used?: number;
  cost_usd?: number;
  turns_used?: number;
  note?: string;
}

export interface AckTaskOverrunArgs {
  task_id: number;
  note?: string;
}

export interface ListMyTasksArgs {
  status_filter?: ('todo' | 'in_progress' | 'review' | 'done' | 'cancelled')[];
  project_id?: number;
  limit?: number;
}

export interface SearchTasksArgs {
  keyword: string;
  project_id?: number;
  status?: 'todo' | 'in_progress' | 'review' | 'done' | 'cancelled';
  limit?: number;
}

export interface UpdateTaskStatusArgs {
  task_id: number;
  status: 'todo' | 'in_progress' | 'review' | 'done' | 'cancelled';
  expected_revision?: number;
}

export interface ReportProgressArgs {
  task_id: number;
  content: string;
  content_type?: string;
}

export interface RequestApprovalArgs {
  task_id: number;
  question: string;
  interaction_type?: string;
  sensitivity_level?: 'low' | 'medium' | 'high' | 'critical';
  options?: string[];
}

export interface SubmitTaskFeedbackArgs {
  task_id: number;
  project_name: string;
  feedback_content: string;
  status: 'in_progress' | 'review' | 'done' | 'cancelled';
  ai_identifier?: string;
}

export interface CreateTaskArgs {
  project_id: number;
  title: string;
  content?: string;
  status?: 'todo' | 'in_progress' | 'review' | 'done' | 'cancelled';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  assignee?: string;
  due_date?: string;
  estimated_hours?: number;
  tags?: string[];
  related_files?: string[];
  required_capabilities?: string[];
  is_ai_task?: boolean;
  ai_identifier?: string;
  /** 任务级预算（软约束）：给执行 Agent 的「这次能花多少」 */
  token_budget?: number;
  time_budget_seconds?: number;
  budget_policy?: { on_overrun?: 'report' | 'stop'; note?: string };
}

export interface GetProjectInfoArgs {
  project_id?: number;
  project_name?: string;
}

export type AgentStatus = 'active' | 'paused' | 'offline' | 'disabled';
export type AgentKind = 'assistant' | 'autonomous' | 'coordinator' | 'external';
export type TaskAssignmentState =
  | 'assigned'
  | 'claimed'
  | 'running'
  | 'waiting_human'
  | 'review'
  | 'done'
  | 'failed'
  | 'cancelled'
  | 'expired';

export interface Pagination {
  page: number;
  per_page: number;
  total: number;
  pages: number;
  has_prev: boolean;
  has_next: boolean;
  prev_num: number | null;
  next_num: number | null;
}

export interface ListResult<T> {
  items: T[];
  pagination: Pagination;
}

export interface Agent {
  id: number;
  owner_id: number;
  name: string;
  description?: string;
  kind: AgentKind;
  status: AgentStatus;
  provider?: string;
  model?: string;
  capabilities: string[];
  config: Record<string, unknown>;
  last_seen_at?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  stats?: {
    active_assignments: number;
    total_runs: number;
  };
}

export interface TaskAssignment {
  id: number;
  task_id: number;
  agent_id: number;
  assigned_by_user_id?: number;
  state: TaskAssignmentState;
  lease_expires_at?: string;
  claimed_at?: string;
  completed_at?: string;
  last_heartbeat_at?: string;
  progress_rate: number;
  notes?: string;
  created_at: string;
  updated_at: string;
  task?: Task;
  agent?: Pick<Agent, 'id' | 'name' | 'kind' | 'status'>;
}

export interface AgentRun {
  id: number;
  task_id: number;
  agent_id: number;
  assignment_id?: number;
  status: 'running' | 'waiting_human' | 'succeeded' | 'failed' | 'cancelled' | 'expired';
  started_at: string;
  ended_at?: string;
  output_summary?: string;
  error?: string;
  input_snapshot: Record<string, unknown>;
  run_metadata: Record<string, unknown>;
}

export interface ListAgentsArgs {
  status?: AgentStatus;
  search?: string;
  page?: number;
  per_page?: number;
}

export interface CreateAgentArgs {
  name: string;
  description?: string;
  kind?: AgentKind;
  status?: AgentStatus;
  provider?: string;
  model?: string;
  capabilities?: string[];
  config?: Record<string, unknown>;
}

export interface UpdateAgentArgs {
  agent_id: number;
  name?: string;
  description?: string;
  kind?: AgentKind;
  status?: AgentStatus;
  provider?: string;
  model?: string;
  capabilities?: string[];
  config?: Record<string, unknown>;
}

export interface HeartbeatAgentArgs {
  agent_id: number;
  status?: AgentStatus;
}

export interface ListAgentAssignmentsArgs {
  agent_id: number;
  state?: TaskAssignmentState;
  page?: number;
  per_page?: number;
}

export interface ListTaskAssignmentsArgs {
  task_id: number;
  state?: TaskAssignmentState | 'active';
  page?: number;
  per_page?: number;
}

export interface TaskEvent {
  id: number;
  task_id: number;
  event_type: string;
  actor_type: 'system' | 'user' | 'agent';
  actor_user_id?: number;
  actor_agent_id?: number;
  payload: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  actor_agent?: Pick<Agent, 'id' | 'name' | 'kind' | 'status'>;
  actor_user?: {
    id: number;
    name?: string;
    email?: string;
  };
}

export interface ListTaskEventsArgs {
  task_id: number;
  page?: number;
  per_page?: number;
}

export type PostableTaskEventType =
  | 'message'
  | 'note'
  | 'question'
  | 'answer'
  | 'handoff'
  | 'blocker'
  | 'decision'
  | 'info';

export interface PostTaskEventArgs {
  task_id: number;
  content?: string;
  event_type?: PostableTaskEventType;
  agent_id?: number;
  to_agent_id?: number;
  payload?: Record<string, unknown>;
}

export interface GetAgentInboxArgs {
  agent_id: number;
  since_id?: number;
  per_page?: number;
  include_self?: boolean;
}

export interface AgentInboxResult {
  items: TaskEvent[];
  agent_id: number;
  count?: number;
  latest_id?: number;
  since_id?: number;
}

export type ReviewQueueAction = 'all' | 'human_feedback' | 'final_review';

export interface ReviewQueueItem {
  assignment: TaskAssignment;
  task?: Task;
  agent?: Agent;
  action: Exclude<ReviewQueueAction, 'all'> | 'review';
  available_actions: string[];
}

export interface ListReviewQueueArgs {
  action?: ReviewQueueAction;
  page?: number;
  per_page?: number;
}

export interface ClaimAgentTaskArgs {
  agent_id: number;
  task_id?: number;
  project_id?: number;
  lease_seconds?: number;
  match_capabilities?: boolean;
  dispatch_source?: 'human';
  dispatch_notes?: string;
  run_metadata?: Record<string, unknown>;
}

export interface ClaimAgentTaskResult {
  agent: Agent;
  assignment: TaskAssignment;
  run: AgentRun;
}

export interface HandoffTaskArgs {
  task_id: number;
  to_agent_id: number;
  from_assignment_id?: number;
  lease_seconds?: number;
  reason?: string;
  notes?: string;
}

export interface HandoffTaskResult {
  from_assignment: TaskAssignment | null;
  assignment: TaskAssignment;
  run: AgentRun;
}

export interface DispatchTasksArgs {
  agent_id: number;
  project_id?: number;
  max_assignments?: number;
  lease_seconds?: number;
  match_capabilities?: boolean;
  require_capability_match?: boolean;
  candidate_agent_ids?: number[];
  include_self?: boolean;
}

export interface DispatchAssignment {
  assignment: TaskAssignment;
  run: AgentRun;
  agent: Agent;
  strategy: 'capability_match' | 'priority_fifo';
  score: number;
  matched_capabilities: string[];
}

export interface DispatchTasksResult {
  coordinator: Agent;
  assignments: DispatchAssignment[];
  summary: {
    claimable_tasks: number;
    available_agents: number;
    dispatched: number;
    skipped_no_match: number;
  };
}

export interface CreateSubtaskArgs {
  task_id: number;
  title: string;
  content?: string;
  priority?: string;
  tags?: string[];
  agent_id?: number;
}

export interface UpdateAgentAssignmentArgs {
  agent_id: number;
  assignment_id: number;
  state?: TaskAssignmentState;
  progress_rate?: number;
  notes?: string;
  feedback_content?: string;
  output_summary?: string;
  error?: string;
  lease_seconds?: number;
  task_status?: Task['status'];
  run_metadata?: Record<string, unknown>;
}

export interface UpdateTaskAssignmentArgs extends Omit<UpdateAgentAssignmentArgs, 'agent_id'> {
  task_id: number;
}

// --- Notifications ---

export interface NotificationItem {
  id: number;
  user_id: number;
  event_type: string;
  task_id?: number;
  agent_id?: number;
  payload: Record<string, unknown>;
  is_read: boolean;
  read_at?: string;
  agent_name?: string;
  task_title?: string;
  created_at: string;
  updated_at: string;
}

export interface ListNotificationsArgs {
  since_id?: number;
  unread_only?: boolean;
  per_page?: number;
}

export interface ListNotificationsResult {
  items: NotificationItem[];
  unread_count: number;
  since_id?: number;
}

export interface MarkNotificationsReadArgs {
  ids?: number[];
  all?: boolean;
}

// --- Shared Context ---

export interface SharedContextEntry {
  id: number;
  task_id: number;
  key: string;
  value: string;
  author_agent_id?: number;
  author_user_id?: number;
  author_agent_name?: string;
  author_user_name?: string;
  created_at: string;
  updated_at: string;
}

export interface GetSharedContextArgs {
  task_id: number;
  key?: string;
}

export interface SetSharedContextArgs {
  task_id: number;
  key: string;
  value: string;
  agent_id?: number;
}

export interface DeleteSharedContextArgs {
  task_id: number;
  entry_id: number;
}

// --- Run Logs ---

export type RunLogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface RunLogEntry {
  id: number;
  run_id: number;
  level: RunLogLevel;
  message: string;
  meta: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface GetRunLogsArgs {
  run_id: number;
  since_id?: number;
  level?: RunLogLevel;
  per_page?: number;
}

export interface GetRunLogsResult {
  items: RunLogEntry[];
  latest_id: number;
  since_id?: number;
  run_id: number;
}

export interface AppendRunLogEntry {
  level?: RunLogLevel;
  message: string;
  meta?: Record<string, unknown>;
}

export interface AppendRunLogsArgs {
  run_id: number;
  entries: AppendRunLogEntry[];
}

// --- Task Templates ---

export interface TaskTemplate {
  id: number;
  owner_id: number;
  name: string;
  description: string;
  title_template: string;
  content_template: string;
  priority: string;
  tags: string[];
  is_ai_task: boolean;
  capabilities: string[];
  created_at: string;
  updated_at: string;
}

export interface CreateTaskTemplateArgs {
  name: string;
  description?: string;
  title_template?: string;
  content_template?: string;
  priority?: string;
  tags?: string[];
  is_ai_task?: boolean;
  capabilities?: string[];
}

export interface InstantiateTaskTemplateArgs {
  template_id: number;
  project_id: number;
  title?: string;
  content?: string;
}

// --- Workflows ---

export interface WorkflowStepDef {
  step_key: string;
  name?: string;
  description?: string;
  order?: number;
  required_capabilities?: string[];
  agent_id?: number;
  task_template_id?: number;
  depends_on?: string[];
  timeout_seconds?: number;
  retry_count?: number;
  on_failure?: 'abort' | 'skip' | 'continue';
}

export interface WorkflowItem {
  id: number;
  owner_id: number;
  name: string;
  description: string;
  version: number;
  definition: Record<string, unknown>;
  is_active: boolean;
  steps: WorkflowStepItem[];
  created_at: string;
  updated_at: string;
}

export interface WorkflowStepItem {
  id: number;
  workflow_id: number;
  step_key: string;
  name: string;
  description: string;
  order: number;
  required_capabilities: string[];
  agent_id?: number;
  task_template_id?: number;
  depends_on: string[];
  timeout_seconds?: number;
  retry_count: number;
  on_failure: string;
}

export interface CreateWorkflowArgs {
  name: string;
  description?: string;
  definition?: Record<string, unknown>;
  is_active?: boolean;
  steps: WorkflowStepDef[];
}

export interface UpdateWorkflowArgs {
  workflow_id: number;
  name?: string;
  description?: string;
  definition?: Record<string, unknown>;
  is_active?: boolean;
  steps?: WorkflowStepDef[];
}

export interface LaunchWorkflowArgs {
  workflow_id: number;
  project_id: number;
  root_task_id?: number;
  context?: Record<string, unknown>;
}

export interface WorkflowStepRunItem {
  id: number;
  run_id: number;
  step_key: string;
  task_id?: number;
  assignment_id?: number;
  agent_id?: number;
  status: string;
  started_at?: string;
  finished_at?: string;
  error?: string;
  attempt: number;
}

export interface WorkflowRunItem {
  id: number;
  workflow_id: number;
  root_task_id?: number;
  project_id: number;
  owner_id: number;
  status: string;
  context: Record<string, unknown>;
  error?: string;
  started_at?: string;
  finished_at?: string;
  step_runs: WorkflowStepRunItem[];
  created_at: string;
  updated_at: string;
}

export interface CompleteWorkflowStepArgs {
  run_id: number;
  step_key: string;
  success?: boolean;
  error?: string;
  result_summary?: string;
}

// --- Agent Capability Registration ---

export interface RegisterCapabilitiesArgs {
  agent_id: number;
  capabilities: string[];
  mode?: 'replace' | 'merge';
}

// --- Personal Agent ---

export interface PersonalAgentProfile {
  id: number;
  user_id: number;
  agent_id: number;
  workspace_id?: number | null;
  display_name?: string | null;
  persona?: string | null;
  language: string;
  timezone?: string | null;
  default_project_id?: number | null;
  auto_accept_delegations: boolean;
  delegation_policy?: Record<string, unknown> | null;
  settings?: Record<string, unknown> | null;
  is_enabled: boolean;
  provisioned_at?: string | null;
  created_at?: string;
  updated_at?: string;
  /** GET /agents/personal 首次自动创建时为 true */
  created?: boolean;
  agent?: Agent;
  owner?: {
    id: number;
    username: string;
    name: string;
    avatar_url?: string | null;
  };
}

export interface GetPersonalAgentArgs {
  workspace_id?: number;
}

export interface UpdatePersonalAgentArgs {
  display_name?: string;
  persona?: string;
  language?: string;
  timezone?: string;
  default_project_id?: number | null;
  auto_accept_delegations?: boolean;
  delegation_policy?: Record<string, unknown>;
  settings?: Record<string, unknown>;
  is_enabled?: boolean;
}

export interface PersonalAgentContextArgs {
  query?: string;
  memory_limit?: number;
}

export interface PersonalAgentMemoryItem {
  id: number;
  scope_type?: string;
  kind?: string;
  title?: string;
  content?: string;
  confidence?: number;
  human_edited?: boolean;
  created_at?: string;
  updated_at?: string;
  scope_label?: string;
  score?: number;
}

export interface PersonalAgentContext {
  personal_agent: {
    id: number | null;
    agent_id?: number;
    name?: string | null;
    display_name?: string | null;
    persona?: string | null;
    language?: string;
    timezone?: string | null;
    capabilities?: string[];
    status?: string | null;
    last_seen_at?: string | null;
    workspace_id?: number | null;
    auto_accept_delegations?: boolean;
  };
  owner: {
    id: number;
    username: string;
    name: string;
  };
  default_project_id?: number | null;
  pending_delegations: {
    incoming: number;
    outgoing: number;
  };
  unread_messages?: number;
  active_assignments: Array<{
    id: number;
    task_id: number;
    state?: string;
    task?: { id: number; title?: string; status?: string };
    created_at?: string;
  }>;
  memories: PersonalAgentMemoryItem[];
  memory_hits?: Array<{
    kind?: string;
    title?: string;
    snippet?: string;
    score?: number;
    scope?: string;
  }>;
}

export interface GetPersonalAgentInboxArgs {
  message_limit?: number;
  delegation_limit?: number;
  assignment_limit?: number;
}

export interface PersonalAgentInbox {
  personal_agent: {
    id: number | null;
    agent_id: number;
    display_name?: string | null;
    persona?: string | null;
    language?: string;
    workspace_id?: number | null;
    auto_accept_delegations?: boolean;
  };
  unread_count: number;
  messages: PersonalAgentMessageItem[];
  pending_delegations: PersonalAgentDelegation[];
  active_assignments: Array<{
    id: number;
    task_id: number;
    state?: string;
    task?: { id: number; title?: string; status?: string };
    created_at?: string;
  }>;
  counts: {
    messages: number;
    pending_delegations: number;
    active_assignments: number;
  };
  cursor: {
    message_id: number;
    delegation_id: number;
    assignment_id: number;
  };
  generated_at: string;
}

export interface DiscoverPersonalAgentsArgs {
  workspace_id?: number;
  search?: string;
  limit?: number;
}

export interface PersonalAgentPeer {
  id: number;
  user_id: number;
  agent_id: number;
  workspace_id?: number | null;
  display_name?: string | null;
  persona?: string | null;
  language?: string;
  is_enabled?: boolean;
  agent?: Agent;
  owner?: {
    id: number;
    username: string;
    name: string;
    avatar_url?: string | null;
  };
}

export interface AddPersonalAgentMemoryArgs {
  title: string;
  content: string;
  kind?: string;
  confidence?: number;
}

export interface ListPersonalAgentMemoriesArgs {
  query?: string;
  kind?: string;
  limit?: number;
}

export interface PersonalAgentMemoryListResult {
  items: PersonalAgentMemoryItem[];
  total: number;
}

export interface PersonalAgentMemorySaveResult {
  created: boolean;
  memory: PersonalAgentMemoryItem;
}

export interface MessagePersonalAgentArgs {
  content: string;
  to_user_id?: number;
  to_agent_id?: number;
  task_id?: number;
  metadata?: Record<string, unknown>;
}

export interface MessagePersonalAgentResult {
  delivered: boolean;
  message_id: number;
  to_agent_id: number;
  to_user_id: number;
}

export interface PersonalAgentMessageItem {
  id: number;
  from_user_id: number;
  from_agent_id: number;
  to_user_id: number;
  to_agent_id: number;
  task_id?: number | null;
  content: string;
  payload?: Record<string, unknown> | null;
  read_at?: string | null;
  unread: boolean;
  direction?: 'incoming' | 'outgoing';
  from_agent_name?: string | null;
  to_agent_name?: string | null;
  created_at?: string;
  task?: { id: number; title: string; status?: string };
}

export interface ListPersonalAgentMessagesArgs {
  direction?: 'incoming' | 'outgoing' | 'all';
  peer_user_id?: number;
  task_id?: number;
  unread_only?: boolean;
  page?: number;
  per_page?: number;
}

export interface PersonalAgentMessageListResult {
  items: PersonalAgentMessageItem[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
    has_prev: boolean;
    has_next: boolean;
  };
  unread_count: number;
}

export interface ReadPersonalAgentMessagesArgs {
  message_ids?: number[];
  peer_user_id?: number;
  all?: boolean;
}

export interface ReadPersonalAgentMessagesResult {
  updated: number;
  unread_count: number;
}

export interface CreatePersonalAgentDelegationArgs {
  task_id: number;
  to_user_id?: number;
  to_agent_id?: number;
  note?: string;
}

export interface ListPersonalAgentDelegationsArgs {
  direction?: 'incoming' | 'outgoing';
  status?: 'pending' | 'accepted' | 'declined' | 'cancelled';
  page?: number;
  per_page?: number;
}

export interface DecidePersonalAgentDelegationArgs {
  delegation_id: number;
  decision: 'accept' | 'decline';
  note?: string;
}

export interface PersonalAgentDelegation {
  id: number;
  task_id: number;
  from_user_id: number;
  from_agent_id: number;
  to_user_id: number;
  to_agent_id: number;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  note?: string | null;
  assignment_id?: number | null;
  decided_at?: string | null;
  created_at?: string;
  updated_at?: string;
  task?: {
    id: number;
    title: string;
    status?: string;
    priority?: string;
    project_id?: number;
  };
  from_agent_name?: string | null;
  to_agent_name?: string | null;
}

export interface DeletePersonalAgentMemoryResult {
  id: number;
  forgotten: boolean;
}

// ── Personal Agent chat & reminders ────────────────────────────

/** 会话里的一条消息（POST /agents/personal/chat 回包里的 user/assistant）。 */
export interface PersonalAgentChatMessage {
  id: number;
  conversation_id?: number | null;
  role: 'user' | 'assistant' | string;
  content: string;
  status?: string;
  created_at?: string | null;
  model?: string | null;
  reasoning?: string | null;
  metadata?: Record<string, unknown>;
  tool_calls?: Array<Record<string, unknown>>;
}

export interface PersonalAgentConversation {
  id: number;
  title?: string | null;
  kind?: string | null;
  task_id?: number | null;
  project_id?: number | null;
  last_message_at?: string | null;
  message_count?: number;
  unread?: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface PersonalAgentChatReply {
  conversation: PersonalAgentConversation;
  user_message: PersonalAgentChatMessage;
  assistant_message: PersonalAgentChatMessage;
}

/** 附件引用：既可以是历史上传得到的 {type:'file_ref'|'image', id}，也可以是内联正文。 */
export interface PersonalAgentChatAttachment {
  type?: 'file_ref' | 'image' | 'text' | string;
  id?: number;
  name?: string;
  mime?: string;
  text_excerpt?: string;
  url?: string;
  [key: string]: unknown;
}

export interface PersonalAgentChatArgs {
  text: string;
  conversation_id?: number;
  task_id?: number;
  project_id?: number;
  attachments?: PersonalAgentChatAttachment[];
  metadata?: Record<string, unknown>;
  /** 默认 true；关掉后模型这一轮拿不到宿主工具。 */
  with_tools?: boolean;
}

export interface PersonalAgentReminder {
  id: number;
  conversation_id?: number | null;
  task_id?: number | null;
  content: string;
  /** UTC ISO 时间（带 Z）。 */
  fire_at: string;
  /** 与 fire_at 等价的用户本地时间口径（无时区后缀）。 */
  fire_at_local?: string;
  fired_at?: string | null;
  status: 'pending' | 'fired' | 'cancelled' | string;
  repeat: 'none' | 'daily' | string;
  seconds_left?: number | null;
  payload?: Record<string, unknown> | null;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SetPersonalAgentReminderArgs {
  content: string;
  /** 「2026-12-28 15:00」/「15:00」/ ISO；按用户本地时间口径解释。 */
  fire_at: string;
  repeat?: 'none' | 'daily';
  task_id?: number;
  conversation_id?: number;
}

export interface ListPersonalAgentRemindersArgs {
  include_fired?: boolean;
  limit?: number;
}

export interface CancelPersonalAgentReminderResult {
  reminder: PersonalAgentReminder;
}

// ── Site federation (cross-instance task hand-off) ──────────────

export interface FederationSite {
  site_id: string;
  site_name?: string;
  site_url?: string | null;
  status?: string;
  enabled?: boolean;
  federation_version?: string;
  has_site_key?: boolean;
  meta?: Record<string, unknown> | null;
}

export interface FederationPeer {
  id: number;
  peer_site_id?: string | null;
  peer_name: string;
  peer_url: string;
  status: string;
  capabilities?: string[];
  labels?: Record<string, string>;
  last_seen_at?: string | null;
  has_peer_key?: boolean;
  has_remote_key?: boolean;
  /** 仅在 POST /federation/peers 创建时回显一次 */
  inbound_key?: string;
}

export interface FederationPeerListResult {
  items: FederationPeer[];
  count: number;
  active: number;
}

export interface FederationDelegation {
  id: number;
  delegation_id: string;
  peer_id: number;
  peer_site_id: string;
  local_task_id?: number | null;
  workspace_id?: number | null;
  title: string;
  instructions?: string | null;
  required_capabilities?: string[];
  placement?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  dod?: Array<Record<string, unknown>>;
  status: string;
  outcome?: Record<string, unknown> | null;
  dispatched_at?: string | null;
  accepted_at?: string | null;
  finished_at?: string | null;
  expires_at?: string | null;
  attempts?: number;
  peer?: { id: number; site_id?: string | null };
}

export interface FederationDelegationListResult {
  items: FederationDelegation[];
  count: number;
}

export interface CreateFederationPeerArgs {
  peer_name: string;
  peer_url: string;
  peer_site_id?: string;
  remote_inbound_key?: string;
  capabilities?: string[];
  labels?: Record<string, string>;
  workspace_id: number;
}

export interface UpdateFederationPeerArgs {
  workspace_id: number;
  peer_name?: string;
  peer_url?: string;
  capabilities?: string[];
  labels?: Record<string, string>;
  status?: string;
  remote_inbound_key?: string;
}

export interface DispatchFederationDelegationArgs {
  workspace_id: number;
  title: string;
  instructions?: string;
  local_task_id?: number;
  required_capabilities?: string[];
  placement?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  dod?: Array<Record<string, unknown>>;
  lease_seconds?: number;
}

export interface SweepFederationArgs {
  workspace_id: number;
}


export interface FederationPeerHealth {
  peer_id: number;
  peer_site_id?: string | null;
  peer_url: string;
  reachable: boolean;
  trusted: boolean;
  remote_site_id?: string;
  remote_configured?: boolean;
  site_id_mismatch?: boolean;
  status_code?: number;
  error?: string | null;
  hint: string;
}


export interface TaskComplexityAssessment {
  task_id: number;
  complexity_score: number;
  recommended_subtasks: number;
  should_split: boolean;
  estimated_hours?: number | null;
  reasoning?: string;
  risk_factors?: string[];
  suggested_focus?: string[];
}
