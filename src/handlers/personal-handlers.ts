import type { HandlerMap } from './types.js';

function ownerLabel(owner: any): string {
  if (!owner) return 'unknown';
  return owner.name || owner.username || `user#${owner.id}`;
}

function agentLabel(profile: any): string {
  const name = profile?.display_name || profile?.agent?.name || `agent#${profile?.agent_id}`;
  return `${name} (agent #${profile?.agent_id}, user #${profile?.user_id})`;
}

export const personalHandlers: HandlerMap = {
  'get_my_personal_agent': async (args, ctx) => {
    const result = await ctx.apiClient.getPersonalAgent(args || {});
    const createdNote = result?.created ? ' (newly provisioned)' : '';
    const summary = [
      `Personal Agent${createdNote}: ${agentLabel(result)}`,
      `workspace: ${result?.workspace_id ?? 'none'} · enabled: ${result?.is_enabled} · auto-accept delegations: ${result?.auto_accept_delegations}`,
      result?.persona ? `persona: ${result.persona}` : 'persona: (not set)',
    ].join('\n');
    return ctx.toToolResponse(summary, result);
  },

  'update_my_personal_agent': async (args, ctx) => {
    const result = await ctx.apiClient.updatePersonalAgent(args);
    const changed = Object.keys(args || {}).filter((k) => (args as any)[k] !== undefined);
    const summary = `Updated Personal Agent ${agentLabel(result)} — fields: ${changed.join(', ') || 'none'}`;
    return ctx.toToolResponse(summary, result);
  },

  'get_personal_agent_context': async (args, ctx) => {
    const result = await ctx.apiClient.getPersonalAgentContext(args || {});
    const pending = result?.pending_delegations || ({} as any);
    const memories = result?.memories || [];
    const assignments = result?.active_assignments || [];
    const lines = [
      `Personal Agent context for ${ownerLabel(result?.owner)}:`,
      `persona: ${result?.personal_agent?.persona || '(not set)'}`,
      `pending delegations — incoming: ${pending.incoming ?? 0}, outgoing: ${pending.outgoing ?? 0}`,
      `unread messages: ${result?.unread_messages ?? 0}`,
      `active assignments: ${assignments.length}`,
      ...assignments.slice(0, 5).map((a: any) => `  - assignment #${a.id} task #${a.task_id} ${a.task?.title || ''} [${a.state}]`),
      `memories: ${memories.length}`,
      ...memories.slice(0, 5).map((m: any) => `  - [${m.kind || 'note'}] ${m.title || `#${m.id}`}`),
    ];
    return ctx.toToolResponse(lines.join('\n'), result);
  },

  'get_personal_agent_inbox': async (args, ctx) => {
    const result = await ctx.apiClient.getPersonalAgentInbox(args || {});
    const counts = result?.counts || ({} as any);
    const messages = result?.messages || [];
    const delegations = result?.pending_delegations || [];
    const assignments = result?.active_assignments || [];
    const lines = [
      `Personal Agent inbox — unread messages: ${result?.unread_count ?? 0}, pending delegations: ${counts.pending_delegations ?? delegations.length}, active assignments: ${counts.active_assignments ?? assignments.length}`,
      ...messages.slice(0, 5).map((m: any) => `  message #${m.id} from ${m.from_agent_name || `agent#${m.from_agent_id}`}: ${String(m.content || '').replace(/\s+/g, ' ').slice(0, 80)}`),
      ...delegations.slice(0, 5).map((d: any) => `  delegation #${d.id} task #${d.task_id} ${d.task?.title ? `"${d.task.title}"` : ''}`),
      ...assignments.slice(0, 5).map((a: any) => `  assignment #${a.id} task #${a.task_id} ${a.task?.title || ''} [${a.state}]`),
    ];
    return ctx.toToolResponse(lines.join('\n'), result);
  },

  'discover_personal_agents': async (args, ctx) => {
    const result = await ctx.apiClient.discoverPersonalAgents(args || {});
    const items = result?.items || [];
    const lines = [`Discovered ${items.length} peer Personal Agent(s):`];
    for (const peer of items) {
      lines.push(`  - ${agentLabel(peer)} · owner ${ownerLabel(peer.owner)} · workspace ${peer.workspace_id ?? '-'}`);
    }
    if (items.length === 0) {
      lines.push('  (no peers in shared workspaces yet)');
    }
    return ctx.toToolResponse(lines.join('\n'), result);
  },

  'list_personal_agent_memories': async (args, ctx) => {
    const result = await ctx.apiClient.listPersonalAgentMemories(args || {});
    const items = result?.items || [];
    const lines = [`Personal memories (${result?.total ?? items.length}):`];
    for (const m of items) {
      lines.push(`  - #${m.id} [${m.kind || 'note'}] ${m.title || '(untitled)'}${m.human_edited ? ' ✎' : ''}`);
    }
    if (items.length === 0) lines.push('  (empty)');
    return ctx.toToolResponse(lines.join('\n'), result);
  },

  'add_personal_agent_memory': async (args, ctx) => {
    const result = await ctx.apiClient.addPersonalAgentMemory(args);
    const memory = result?.memory;
    const summary = result?.created
      ? `Saved personal memory #${memory?.id}: ${memory?.title || ''}`
      : `Personal memory already exists (#${memory?.id}), reused existing entry.`;
    return ctx.toToolResponse(summary, result);
  },

  'forget_personal_agent_memory': async (args, ctx) => {
    const memoryId = Number(args?.memory_id);
    if (!Number.isFinite(memoryId) || memoryId <= 0) {
      throw new Error('memory_id must be a positive integer');
    }
    const result = await ctx.apiClient.forgetPersonalAgentMemory(memoryId);
    return ctx.toToolResponse(`Forgot personal memory #${memoryId}.`, result);
  },

  'message_personal_agent': async (args, ctx) => {
    const result = await ctx.apiClient.messagePersonalAgent(args);
    const summary = `Delivered message to Personal Agent #${result?.to_agent_id} (user #${result?.to_user_id}).`;
    return ctx.toToolResponse(summary, result);
  },

  'list_personal_agent_messages': async (args, ctx) => {
    const result = await ctx.apiClient.listPersonalAgentMessages(args || {});
    const items = result?.items || [];
    const total = result?.pagination?.total ?? items.length;
    const lines = [`Personal Agent messages (${total}, unread ${result?.unread_count ?? 0}):`];
    for (const m of items) {
      const preview = String(m.content || '').replace(/\s+/g, ' ').slice(0, 80);
      const task = m.task?.title ? ` · task "${m.task.title}"` : '';
      lines.push(
        `  - #${m.id} [${m.unread ? 'unread' : 'read'}] ${m.from_agent_name || `agent#${m.from_agent_id}`} → ${m.to_agent_name || `agent#${m.to_agent_id}`}: ${preview}${task}`,
      );
    }
    if (items.length === 0) lines.push('  (empty)');
    return ctx.toToolResponse(lines.join('\n'), result);
  },

  'read_personal_agent_messages': async (args, ctx) => {
    const hasIds = Array.isArray(args?.message_ids) && args.message_ids.length > 0;
    const hasPeer = args?.peer_user_id != null;
    if (!hasIds && !hasPeer && !args?.all) {
      throw new Error('one of message_ids, peer_user_id or all is required');
    }
    const result = await ctx.apiClient.readPersonalAgentMessages(args);
    return ctx.toToolResponse(
      `Marked ${result?.updated ?? 0} message(s) as read; ${result?.unread_count ?? 0} unread remaining.`,
      result,
    );
  },

  'create_personal_agent_delegation': async (args, ctx) => {
    const result = await ctx.apiClient.createPersonalAgentDelegation(args);
    const summary = [
      `Delegation #${result?.id} created for task #${result?.task_id} → ${result?.to_agent_name || `agent#${result?.to_agent_id}`}.`,
      `status: ${result?.status} — the target user must accept before an assignment is created.`,
    ].join('\n');
    return ctx.toToolResponse(summary, result);
  },

  'list_personal_agent_delegations': async (args, ctx) => {
    const result = await ctx.apiClient.listPersonalAgentDelegations(args || {});
    const items = result?.items || [];
    const total = result?.pagination?.total ?? items.length;
    const lines = [`Personal Agent delegations (${total}):`];
    for (const d of items) {
      lines.push(`  - #${d.id} [${d.status}] task #${d.task_id} ${d.task?.title ? `"${d.task.title}"` : ''} ${d.from_user_id} → ${d.to_user_id}`);
    }
    if (items.length === 0) lines.push('  (none)');
    return ctx.toToolResponse(lines.join('\n'), result);
  },

  'decide_personal_agent_delegation': async (args, ctx) => {
    const decision = args?.decision === 'decline' ? 'decline' : 'accept';
    const result = await ctx.apiClient.decidePersonalAgentDelegation({
      delegation_id: args?.delegation_id,
      decision,
      note: args?.note,
    });
    const summary = decision === 'accept'
      ? `Accepted delegation #${result?.id}; assignment #${result?.assignment_id} created for task #${result?.task_id}.`
      : `Declined delegation #${result?.id} for task #${result?.task_id}.`;
    return ctx.toToolResponse(summary, result);
  },

  'cancel_personal_agent_delegation': async (args, ctx) => {
    const delegationId = Number(args?.delegation_id);
    if (!Number.isFinite(delegationId) || delegationId <= 0) {
      throw new Error('delegation_id must be a positive integer');
    }
    const result = await ctx.apiClient.cancelPersonalAgentDelegation(delegationId);
    return ctx.toToolResponse(`Cancelled delegation #${delegationId}.`, result);
  },

  'personal_agent_chat': async (args, ctx) => {
    const text = String(args?.text ?? '').trim();
    if (!text) {
      throw new Error('text is required');
    }
    const conversationId = args?.conversation_id;
    if (conversationId !== undefined && conversationId !== null) {
      const parsed = Number(conversationId);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error('conversation_id must be a positive integer');
      }
      args = { ...args, conversation_id: parsed };
    }
    const reply = await ctx.apiClient.sendPersonalAgentChat(args);
    const conversation = reply?.conversation;
    const assistant = reply?.assistant_message;
    const lines = [
      conversation?.id
        ? `Personal Agent reply in conversation #${conversation.id}${conversation.title ? ` "${conversation.title}"` : ''}.`
        : 'Personal Agent reply received.',
      assistant?.content ? String(assistant.content) : '(empty reply)',
    ];
    if (reply?.user_message?.id != null && assistant?.id != null) {
      lines.push(
        `messages: user #${reply.user_message.id}, assistant #${assistant.id}` +
          (conversation?.id ? ` · pass conversation_id=${conversation.id} to continue the same thread.` : ''),
      );
    }
    return ctx.toToolResponse(lines.join('\n'), reply);
  },

  'set_personal_agent_reminder': async (args, ctx) => {
    const content = String(args?.content ?? '').trim();
    if (!content) {
      throw new Error('content is required');
    }
    const fireAt = String(args?.fire_at ?? '').trim();
    if (!fireAt) {
      throw new Error('fire_at is required (e.g. "2026-12-28 15:00" or "15:00")');
    }
    const repeat = args?.repeat;
    if (repeat !== undefined && repeat !== null && repeat !== 'none' && repeat !== 'daily') {
      throw new Error('repeat must be "none" or "daily"');
    }
    const reminder = await ctx.apiClient.setPersonalAgentReminder({
      ...args,
      content,
      fire_at: fireAt,
    });
    const summary = [
      `Reminder #${reminder?.id} created for ${reminder?.fire_at_local || reminder?.fire_at}` +
        (reminder?.repeat && reminder.repeat !== 'none' ? ` (repeats ${reminder.repeat})` : '') + '.',
      `content: ${reminder?.content ?? content}`,
      reminder?.seconds_left != null ? `fires in ${reminder.seconds_left}s.` : '',
    ].filter(Boolean).join('\n');
    return ctx.toToolResponse(summary, reminder);
  },

  'list_personal_agent_reminders': async (args, ctx) => {
    const result = await ctx.apiClient.listPersonalAgentReminders(args || {});
    const items = result?.items || [];
    const lines = [
      `Personal Agent reminders (${result?.total ?? items.length})` +
        (result?.just_fired ? `; ${result.just_fired} just fired` : '') + ':',
    ];
    for (const r of items) {
      lines.push(
        `  - #${r.id} [${r.status}] ${r.fire_at_local || r.fire_at}` +
          (r.repeat && r.repeat !== 'none' ? ` (${r.repeat})` : '') +
          `: ${String(r.content || '').replace(/\s+/g, ' ').slice(0, 80)}`,
      );
    }
    if (items.length === 0) lines.push('  (none)');
    return ctx.toToolResponse(lines.join('\n'), result);
  },

  'cancel_personal_agent_reminder': async (args, ctx) => {
    const reminderId = Number(args?.reminder_id);
    if (!Number.isFinite(reminderId) || reminderId <= 0) {
      throw new Error('reminder_id must be a positive integer');
    }
    const reminder = await ctx.apiClient.cancelPersonalAgentReminder(reminderId);
    return ctx.toToolResponse(
      `Cancelled reminder #${reminderId} (status: ${reminder?.status ?? 'cancelled'}).`,
      reminder,
    );
  },
};
