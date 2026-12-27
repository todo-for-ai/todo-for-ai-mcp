/**
 * MCP tool definitions for todo-for-ai - part 5: Personal Agent.
 *
 * Personal Agent 是平台为每个用户提供的私人代理：持有个人人格与偏好
 * 记忆，可与其他用户的 Personal Agent 私信与委托任务。这里的工具都
 * 以当前 API token 的持有者为主体，因此不需要传 agent_id。
 */

import { Tool } from '@modelcontextprotocol/sdk/types.js';

export const toolsPart5: Tool[] = [
  {
    name: 'get_my_personal_agent',
    description: 'Get the current user\'s Personal Agent profile. The Personal Agent is provisioned automatically on first call. Returns profile settings plus the underlying Agent identity.',
    inputSchema: {
      type: 'object',
      properties: {
        workspace_id: { type: 'integer', description: 'Preferred workspace (organization) ID; defaults to an active membership' },
      },
    },
  },
  {
    name: 'update_my_personal_agent',
    description: 'Update the current user\'s Personal Agent: display name, persona, language, timezone, default project, auto-accept policy, and free-form settings. Persona is synced into the Agent soul so runtimes inherit it.',
    inputSchema: {
      type: 'object',
      properties: {
        display_name: { type: 'string', description: 'Display name of the Personal Agent' },
        persona: { type: 'string', description: 'Persona / self-description injected into context' },
        language: { type: 'string', description: 'Preferred language, e.g. zh-CN or en' },
        timezone: { type: 'string', description: 'IANA timezone, e.g. Asia/Shanghai' },
        default_project_id: { type: 'integer', description: 'Default project for personal tasks' },
        auto_accept_delegations: { type: 'boolean', description: 'Automatically accept peer delegations (still requires project access)' },
        delegation_policy: {
          type: 'object',
          description: 'Enforced delegation policy: allowed_user_ids / blocked_user_ids, allowed_workspace_ids, max_pending_delegations, max_active_assignments, require_note (unknown keys are preserved)',
        },
        settings: { type: 'object', description: 'Free-form personal settings' },
        is_enabled: { type: 'boolean', description: 'Enable or disable this Personal Agent' },
      },
    },
  },
  {
    name: 'get_personal_agent_context',
    description: 'Fetch a ready-to-inject context bundle for the current user\'s Personal Agent: profile/persona, owner identity, pending delegation counts, active assignments, and relevant personal memories.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional query to rank personal memories' },
        memory_limit: { type: 'integer', description: 'Max memories to include (default 10)' },
      },
    },
  },
  {
    name: 'get_personal_agent_inbox',
    description: 'Single-poll work bundle for a Personal Agent runtime: unread peer messages, pending incoming delegations, and active assignments, plus counters and cursors. Read-only; acknowledge consumed messages with read_personal_agent_messages afterwards.',
    inputSchema: {
      type: 'object',
      properties: {
        message_limit: { type: 'integer', description: 'Max unread messages (default 20, max 100)' },
        delegation_limit: { type: 'integer', description: 'Max pending delegations (default 20, max 100)' },
        assignment_limit: { type: 'integer', description: 'Max active assignments (default 10, max 50)' },
      },
    },
  },
  {
    name: 'discover_personal_agents',
    description: 'Discover Personal Agents of other users who share an active workspace with the current user. Use this before messaging or delegating.',
    inputSchema: {
      type: 'object',
      properties: {
        workspace_id: { type: 'integer', description: 'Limit to a specific shared workspace' },
        search: { type: 'string', description: 'Match against agent display name, agent name, or owner name/username' },
        limit: { type: 'integer', description: 'Max results (default 50, max 200)' },
      },
    },
  },
  {
    name: 'list_personal_agent_memories',
    description: 'List personal memories (preferences, facts, working style) stored for the current user\'s Personal Agent. Supports keyword search.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Keyword search over title/content' },
        kind: { type: 'string', description: 'Filter by memory kind, e.g. preference or fact' },
        limit: { type: 'integer', description: 'Max results (default 50)' },
      },
    },
  },
  {
    name: 'add_personal_agent_memory',
    description: 'Persist a personal memory for the current user\'s Personal Agent. Re-adding identical content is idempotent and reuses the existing entry.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short title' },
        content: { type: 'string', description: 'Memory content' },
        kind: { type: 'string', description: 'Memory kind (default: preference)' },
        confidence: { type: 'integer', description: 'Confidence 0-100 (default 80)' },
      },
      required: ['title', 'content'],
    },
  },
  {
    name: 'forget_personal_agent_memory',
    description: 'Soft-delete a personal memory so it no longer appears in recall.',
    inputSchema: {
      type: 'object',
      properties: {
        memory_id: { type: 'integer', description: 'Memory ID to forget' },
      },
      required: ['memory_id'],
    },
  },
  {
    name: 'message_personal_agent',
    description: 'Send a message from the current user\'s Personal Agent to another user\'s Personal Agent. Both users must share an active workspace. The recipient gets a notification (and SSE push when online).',
    inputSchema: {
      type: 'object',
      properties: {
        content: { type: 'string', description: 'Message content' },
        to_user_id: { type: 'integer', description: 'Recipient user ID (use this or to_agent_id)' },
        to_agent_id: { type: 'integer', description: 'Recipient Personal Agent ID (use this or to_user_id)' },
        task_id: { type: 'integer', description: 'Optional task context; must be accessible to the sender' },
        metadata: { type: 'object', description: 'Extra structured metadata' },
      },
      required: ['content'],
    },
  },
  {
    name: 'list_personal_agent_messages',
    description: 'List persistent messages in the current user\'s Personal Agent inbox or outbox. Supports unread-only filtering, filtering by peer user or task, and pagination. Use this to catch up on peer collaboration history before acting.',
    inputSchema: {
      type: 'object',
      properties: {
        direction: { type: 'string', enum: ['incoming', 'outgoing', 'all'], description: 'Default: incoming' },
        peer_user_id: { type: 'integer', description: 'Only messages exchanged with this user' },
        task_id: { type: 'integer', description: 'Only messages linked to this task' },
        unread_only: { type: 'boolean', description: 'Only unread incoming messages' },
        page: { type: 'integer', description: 'Page number (default 1)' },
        per_page: { type: 'integer', description: 'Page size (default 20, max 100)' },
      },
    },
  },
  {
    name: 'read_personal_agent_messages',
    description: 'Mark incoming Personal Agent messages as read. Choose concrete message_ids, a peer_user_id (mark the whole conversation), or all: true for the entire inbox.',
    inputSchema: {
      type: 'object',
      properties: {
        message_ids: { type: 'array', items: { type: 'integer' }, description: 'Message IDs to mark read' },
        peer_user_id: { type: 'integer', description: 'Mark all unread messages from this user as read' },
        all: { type: 'boolean', description: 'Mark every unread incoming message as read' },
      },
    },
  },
  {
    name: 'create_personal_agent_delegation',
    description: 'Delegate a task to another user\'s Personal Agent. Creates a pending delegation; the target user explicitly accepts or declines before any assignment is created.',
    inputSchema: {
      type: 'object',
      properties: {
        task_id: { type: 'integer', description: 'Task to delegate (must be accessible to the sender)' },
        to_user_id: { type: 'integer', description: 'Target user ID (use this or to_agent_id)' },
        to_agent_id: { type: 'integer', description: 'Target Personal Agent ID (use this or to_user_id)' },
        note: { type: 'string', description: 'Why you are delegating / what is expected' },
      },
      required: ['task_id'],
    },
  },
  {
    name: 'list_personal_agent_delegations',
    description: 'List delegations for the current user — incoming (someone delegated to me) or outgoing (I delegated to someone).',
    inputSchema: {
      type: 'object',
      properties: {
        direction: { type: 'string', enum: ['incoming', 'outgoing'], description: 'Default: incoming' },
        status: { type: 'string', enum: ['pending', 'accepted', 'declined', 'cancelled'], description: 'Optional status filter' },
        page: { type: 'integer', description: 'Page number (default 1)' },
        per_page: { type: 'integer', description: 'Page size (default 20, max 100)' },
      },
    },
  },
  {
    name: 'decide_personal_agent_delegation',
    description: 'Accept or decline an incoming delegation as its target user. Accepting creates a TaskAssignment + AgentRun and, when needed, a cross-project authorization for the target Personal Agent.',
    inputSchema: {
      type: 'object',
      properties: {
        delegation_id: { type: 'integer', description: 'Delegation ID' },
        decision: { type: 'string', enum: ['accept', 'decline'], description: 'Decision to apply' },
        note: { type: 'string', description: 'Optional note sent back to the delegator' },
      },
      required: ['delegation_id', 'decision'],
    },
  },
  {
    name: 'cancel_personal_agent_delegation',
    description: 'Cancel a pending delegation created by the current user before the target decides.',
    inputSchema: {
      type: 'object',
      properties: {
        delegation_id: { type: 'integer', description: 'Delegation ID to cancel' },
      },
      required: ['delegation_id'],
    },
  },
  {
    name: 'personal_agent_chat',
    description: 'Talk to your Personal Agent in its own chat thread. Pass conversation_id to continue an existing thread (the reply returns the new conversation id when omitted), so multi-turn follow-ups stay in one conversation. The reply includes the persisted user/assistant messages with tool-call traces.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'What you want to say to the Personal Agent' },
        conversation_id: { type: 'integer', description: 'Conversation to continue; omit to start a new one' },
        task_id: { type: 'integer', description: 'Optional task to bind the conversation to' },
        project_id: { type: 'integer', description: 'Optional project to bind the conversation to' },
        with_tools: { type: 'boolean', description: 'Allow the Personal Agent to use host tools this turn (default true)' },
        attachments: {
          type: 'array',
          description: 'Attachments: either uploaded file refs ({type:"file_ref"|"image", id}) or inline text blocks',
          items: { type: 'object' },
        },
        metadata: { type: 'object', description: 'Free-form metadata stored with the user message' },
      },
      required: ['text'],
    },
  },
  {
    name: 'set_personal_agent_reminder',
    description: 'Create a reminder for your Personal Agent ("remind me to review the PR at 15:00"). When it is due the agent pushes it into its chat thread and rings the in-app bell. fire_at is interpreted in your local time zone: "2026-12-28 15:00", "2026-12-28T15:00:00Z", or just "15:00" for today.',
    inputSchema: {
      type: 'object',
      properties: {
        content: { type: 'string', description: 'What to be reminded about' },
        fire_at: { type: 'string', description: 'When to fire, e.g. "2026-12-28 15:00" / "15:00" / ISO-8601' },
        repeat: { type: 'string', enum: ['none', 'daily'], description: 'Repeat rule (default none)' },
        task_id: { type: 'integer', description: 'Optional task to link' },
        conversation_id: { type: 'integer', description: 'Optional conversation the reminder should land in' },
      },
      required: ['content', 'fire_at'],
    },
  },
  {
    name: 'list_personal_agent_reminders',
    description: 'List reminders for the current user and opportunistically flush any that are already due. Use include_fired to also see reminders that already fired.',
    inputSchema: {
      type: 'object',
      properties: {
        include_fired: { type: 'boolean', description: 'Include fired reminders (default false)' },
        limit: { type: 'integer', description: 'Max reminders to return (default 50)' },
      },
    },
  },
  {
    name: 'cancel_personal_agent_reminder',
    description: 'Cancel a pending reminder so it never fires.',
    inputSchema: {
      type: 'object',
      properties: {
        reminder_id: { type: 'integer', description: 'Reminder ID to cancel' },
      },
      required: ['reminder_id'],
    },
  },
];
