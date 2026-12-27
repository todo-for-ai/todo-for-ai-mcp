/**
 * Personal Agent API methods.
 *
 * 每个用户拥有一个 Personal Agent：这里封装个人画像/上下文/记忆/
 * 同侪发现，以及跨用户的私信与任务委托。所有端点都基于当前 token
 * 的持有者，因此不需要显式传 agent_id。
 */

import type {
  AddPersonalAgentMemoryArgs,
  CreatePersonalAgentDelegationArgs,
  DecidePersonalAgentDelegationArgs,
  DiscoverPersonalAgentsArgs,
  GetPersonalAgentArgs,
  GetPersonalAgentInboxArgs,
  ListPersonalAgentDelegationsArgs,
  ListPersonalAgentMemoriesArgs,
  ListPersonalAgentMessagesArgs,
  MessagePersonalAgentArgs,
  MessagePersonalAgentResult,
  PersonalAgentContext,
  PersonalAgentContextArgs,
  PersonalAgentDelegation,
  PersonalAgentInbox,
  PersonalAgentMemoryListResult,
  PersonalAgentMemorySaveResult,
  PersonalAgentMessageListResult,
  PersonalAgentPeer,
  PersonalAgentProfile,
  ReadPersonalAgentMessagesArgs,
  ReadPersonalAgentMessagesResult,
  DeletePersonalAgentMemoryResult,
  PersonalAgentChatArgs,
  PersonalAgentChatReply,
  PersonalAgentReminder,
  SetPersonalAgentReminderArgs,
  ListPersonalAgentRemindersArgs,
  UpdatePersonalAgentArgs,
} from '../types.js';
import type { MethodHelpers } from './context.js';
import { logger } from '../logger.js';

const BASE = 'agents/personal';

export async function getPersonalAgent(
  helpers: MethodHelpers,
  args?: GetPersonalAgentArgs,
): Promise<PersonalAgentProfile> {
  logger.info('[API_CLIENT] Getting my Personal Agent');
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(BASE, {
      params: helpers.compactParams({ workspace_id: args?.workspace_id }),
    });
    return helpers.unwrapApiData<PersonalAgentProfile>(response.data);
  }, 'getPersonalAgent');
}

export async function updatePersonalAgent(
  helpers: MethodHelpers,
  args: UpdatePersonalAgentArgs,
): Promise<PersonalAgentProfile> {
  logger.info('[API_CLIENT] Updating my Personal Agent');
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.put(
      BASE,
      helpers.compactParams({ ...args }),
    );
    return helpers.unwrapApiData<PersonalAgentProfile>(response.data);
  }, 'updatePersonalAgent');
}

export async function getPersonalAgentContext(
  helpers: MethodHelpers,
  args?: PersonalAgentContextArgs,
): Promise<PersonalAgentContext> {
  logger.info('[API_CLIENT] Getting Personal Agent context');
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`${BASE}/context`, {
      params: helpers.compactParams({
        query: args?.query,
        memory_limit: args?.memory_limit,
      }),
    });
    return helpers.unwrapApiData<PersonalAgentContext>(response.data);
  }, 'getPersonalAgentContext');
}

export async function getPersonalAgentInbox(
  helpers: MethodHelpers,
  args?: GetPersonalAgentInboxArgs,
): Promise<PersonalAgentInbox> {
  logger.info('[API_CLIENT] Polling Personal Agent inbox');
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`${BASE}/inbox`, {
      params: helpers.compactParams({
        message_limit: args?.message_limit,
        delegation_limit: args?.delegation_limit,
        assignment_limit: args?.assignment_limit,
      }),
    });
    return helpers.unwrapApiData<PersonalAgentInbox>(response.data);
  }, 'getPersonalAgentInbox');
}

export async function discoverPersonalAgents(
  helpers: MethodHelpers,
  args?: DiscoverPersonalAgentsArgs,
): Promise<{ items: PersonalAgentPeer[]; total: number }> {
  logger.info('[API_CLIENT] Discovering peer Personal Agents');
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`${BASE}/discover`, {
      params: helpers.compactParams({
        workspace_id: args?.workspace_id,
        search: args?.search,
        limit: args?.limit,
      }),
    });
    return helpers.unwrapApiData<{ items: PersonalAgentPeer[]; total: number }>(response.data);
  }, 'discoverPersonalAgents');
}

export async function listPersonalAgentMemories(
  helpers: MethodHelpers,
  args?: ListPersonalAgentMemoriesArgs,
): Promise<PersonalAgentMemoryListResult> {
  logger.info('[API_CLIENT] Listing personal memories');
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`${BASE}/memories`, {
      params: helpers.compactParams({
        query: args?.query,
        kind: args?.kind,
        limit: args?.limit,
      }),
    });
    return helpers.unwrapApiData<PersonalAgentMemoryListResult>(response.data);
  }, 'listPersonalAgentMemories');
}

export async function addPersonalAgentMemory(
  helpers: MethodHelpers,
  args: AddPersonalAgentMemoryArgs,
): Promise<PersonalAgentMemorySaveResult> {
  logger.info('[API_CLIENT] Saving personal memory', { kind: args.kind });
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`${BASE}/memories`, helpers.compactParams({
      title: args.title,
      content: args.content,
      kind: args.kind,
      confidence: args.confidence,
    }));
    return helpers.unwrapApiData<PersonalAgentMemorySaveResult>(response.data);
  }, 'addPersonalAgentMemory');
}

export async function forgetPersonalAgentMemory(
  helpers: MethodHelpers,
  memoryId: number,
): Promise<DeletePersonalAgentMemoryResult> {
  logger.info(`[API_CLIENT] Forgetting personal memory ${memoryId}`);
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.delete(`${BASE}/memories/${memoryId}`);
    return helpers.unwrapApiData<DeletePersonalAgentMemoryResult>(response.data);
  }, `forgetPersonalAgentMemory(${memoryId})`);
}

export async function messagePersonalAgent(
  helpers: MethodHelpers,
  args: MessagePersonalAgentArgs,
): Promise<MessagePersonalAgentResult> {
  logger.info('[API_CLIENT] Messaging a peer Personal Agent', {
    toUserId: args.to_user_id,
    toAgentId: args.to_agent_id,
  });
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`${BASE}/message`, helpers.compactParams({
      content: args.content,
      to_user_id: args.to_user_id,
      to_agent_id: args.to_agent_id,
      task_id: args.task_id,
      metadata: args.metadata,
    }));
    return helpers.unwrapApiData<MessagePersonalAgentResult>(response.data);
  }, 'messagePersonalAgent');
}

export async function listPersonalAgentMessages(
  helpers: MethodHelpers,
  args?: ListPersonalAgentMessagesArgs,
): Promise<PersonalAgentMessageListResult> {
  logger.info('[API_CLIENT] Listing Personal Agent messages', {
    direction: args?.direction,
    unreadOnly: args?.unread_only,
  });
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`${BASE}/messages`, {
      params: helpers.compactParams({
        direction: args?.direction,
        peer_user_id: args?.peer_user_id,
        task_id: args?.task_id,
        unread_only: args?.unread_only,
        page: args?.page,
        per_page: args?.per_page,
      }),
    });
    return helpers.unwrapApiData<PersonalAgentMessageListResult>(response.data);
  }, 'listPersonalAgentMessages');
}

export async function readPersonalAgentMessages(
  helpers: MethodHelpers,
  args: ReadPersonalAgentMessagesArgs,
): Promise<ReadPersonalAgentMessagesResult> {
  logger.info('[API_CLIENT] Marking Personal Agent messages read');
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(
      `${BASE}/messages/read`,
      helpers.compactParams({
        message_ids: args.message_ids,
        peer_user_id: args.peer_user_id,
        all: args.all,
      }),
    );
    return helpers.unwrapApiData<ReadPersonalAgentMessagesResult>(response.data);
  }, 'readPersonalAgentMessages');
}

export async function createPersonalAgentDelegation(
  helpers: MethodHelpers,
  args: CreatePersonalAgentDelegationArgs,
): Promise<PersonalAgentDelegation> {
  logger.info(`[API_CLIENT] Delegating task ${args.task_id} to a peer Personal Agent`);
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`${BASE}/delegations`, helpers.compactParams({
      task_id: args.task_id,
      to_user_id: args.to_user_id,
      to_agent_id: args.to_agent_id,
      note: args.note,
    }));
    return helpers.unwrapApiData<PersonalAgentDelegation>(response.data);
  }, 'createPersonalAgentDelegation');
}

export async function listPersonalAgentDelegations(
  helpers: MethodHelpers,
  args?: ListPersonalAgentDelegationsArgs,
): Promise<{
  items: PersonalAgentDelegation[];
  pagination: { page: number; per_page: number; total: number; has_prev: boolean; has_next: boolean };
}> {
  logger.info('[API_CLIENT] Listing personal delegations', {
    direction: args?.direction,
    status: args?.status,
  });
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`${BASE}/delegations`, {
      params: helpers.compactParams({
        direction: args?.direction,
        status: args?.status,
        page: args?.page,
        per_page: args?.per_page,
      }),
    });
    return helpers.unwrapApiData<any>(response.data);
  }, 'listPersonalAgentDelegations');
}

export async function decidePersonalAgentDelegation(
  helpers: MethodHelpers,
  args: DecidePersonalAgentDelegationArgs,
): Promise<PersonalAgentDelegation> {
  logger.info(`[API_CLIENT] ${args.decision} delegation ${args.delegation_id}`);
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(
      `${BASE}/delegations/${args.delegation_id}/${args.decision}`,
      helpers.compactParams({ note: args.note }),
    );
    return helpers.unwrapApiData<PersonalAgentDelegation>(response.data);
  }, `decidePersonalAgentDelegation(${args.delegation_id})`);
}

export async function cancelPersonalAgentDelegation(
  helpers: MethodHelpers,
  delegationId: number,
): Promise<PersonalAgentDelegation> {
  logger.info(`[API_CLIENT] Cancelling delegation ${delegationId}`);
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(
      `${BASE}/delegations/${delegationId}/cancel`,
    );
    return helpers.unwrapApiData<PersonalAgentDelegation>(response.data);
  }, `cancelPersonalAgentDelegation(${delegationId})`);
}

/**
 * 发言（POST agents/personal/chat）。
 *
 * 带 `conversation_id` 就是在同一条会话里续聊；不带则由后端新建一条并把
 * 新会话 id 放在回包的 `conversation.id` 里 —— 调用方要续聊必须把这个
 * id 记下来，否则每轮都会开新会话。
 */
export async function sendPersonalAgentChat(
  helpers: MethodHelpers,
  args: PersonalAgentChatArgs,
): Promise<PersonalAgentChatReply> {
  logger.info('[API_CLIENT] Sending Personal Agent chat', {
    conversationId: args.conversation_id,
    withTools: args.with_tools,
    attachments: Array.isArray(args.attachments) ? args.attachments.length : 0,
  });
  const body = helpers.compactParams({
    text: args.text,
    conversation_id: args.conversation_id,
    task_id: args.task_id,
    project_id: args.project_id,
    attachments: Array.isArray(args.attachments) && args.attachments.length
      ? args.attachments
      : undefined,
    metadata: args.metadata && Object.keys(args.metadata).length ? args.metadata : undefined,
    with_tools: args.with_tools === undefined ? undefined : Boolean(args.with_tools),
  });
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`${BASE}/chat`, body);
    return helpers.unwrapApiData<PersonalAgentChatReply>(response.data);
  }, 'sendPersonalAgentChat');
}

/** 建提醒（POST agents/personal/reminders）。fire_at 按用户本机时间口径解释。 */
export async function setPersonalAgentReminder(
  helpers: MethodHelpers,
  args: SetPersonalAgentReminderArgs,
): Promise<PersonalAgentReminder> {
  logger.info('[API_CLIENT] Creating Personal Agent reminder', {
    repeat: args.repeat,
    hasTaskId: args.task_id != null,
  });
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(
      `${BASE}/reminders`,
      helpers.compactParams({
        content: args.content,
        fire_at: args.fire_at,
        repeat: args.repeat,
        task_id: args.task_id,
        conversation_id: args.conversation_id,
      }),
    );
    return helpers.unwrapApiData<PersonalAgentReminder>(response.data);
  }, 'setPersonalAgentReminder');
}

/** 列提醒（GET agents/personal/reminders）；顺带触发一次到点补发。 */
export async function listPersonalAgentReminders(
  helpers: MethodHelpers,
  args?: ListPersonalAgentRemindersArgs,
): Promise<{ items: PersonalAgentReminder[]; total: number; just_fired: number }> {
  logger.info('[API_CLIENT] Listing Personal Agent reminders');
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`${BASE}/reminders`, {
      params: helpers.compactParams({
        include_fired: args?.include_fired,
        limit: args?.limit,
      }),
    });
    return helpers.unwrapApiData<{
      items: PersonalAgentReminder[];
      total: number;
      just_fired: number;
    }>(response.data);
  }, 'listPersonalAgentReminders');
}

/** 取消提醒（POST agents/personal/reminders/<id>/cancel）。 */
export async function cancelPersonalAgentReminder(
  helpers: MethodHelpers,
  reminderId: number,
): Promise<PersonalAgentReminder> {
  logger.info(`[API_CLIENT] Cancelling reminder ${reminderId}`);
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(
      `${BASE}/reminders/${reminderId}/cancel`,
    );
    return helpers.unwrapApiData<PersonalAgentReminder>(response.data);
  }, `cancelPersonalAgentReminder(${reminderId})`);
}
