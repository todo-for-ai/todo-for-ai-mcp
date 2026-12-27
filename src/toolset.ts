/**
 * MCP 工具分级加载（借鉴 claude-task-master 的 TASK_MASTER_TOOLS）。
 *
 * 问题：本仓库有 279 个 MCP 工具，全部一次性暴露给模型会：
 * - 吃掉大量上下文（每个工具的 schema 都要进 prompt）；
 * - 大幅提高选错工具的概率；
 * - 让模型在「该用哪个」上浪费 token。
 *
 * 方案：按 `TODO_MCP_TOOLSET=core|standard|all` 选择暴露面，默认 `core`。
 * 未暴露的工具调用会被显式拒绝并提示如何启用（而不是「未知工具」）。
 *
 * 分级依据（不是随手砍）：
 * - core：外部 Agent 干活的最小闭环——领任务/读任务/报进度/提交/反馈/审批，
 *   加上站点联邦派活、个人收件箱与个人代理对话/提醒。任何 Agent 接入都先要这些。
 * - standard：协作编排常用件——工作流步骤、能力注册、广播、交接、指标、编排、消息。
 * - all：全量（大量分析/治理类工具在这里，按需打开）。
 */

import type { Tool } from '@modelcontextprotocol/sdk/types.js';
import { toolsPart1 } from './tools-part1.js';
import { toolsPart2 } from './tools-part2.js';
import { toolsPart3 } from './tools-part3.js';
import { toolsPart4 } from './tools-part4.js';
import { toolsPart5 } from './tools-part5.js';
import { toolsPart6 } from './tools-part6.js';

export type Toolset = 'core' | 'standard' | 'all';

/** 外部 Agent 干活的最小闭环（名字均已核对存在） */
const CORE_TOOLS = new Set<string>([
  // 任务执行闭环
  'get_project_tasks_by_name', 'get_task_by_id', 'get_task_evidence', 'set_task_dod',
  'get_task_budget', 'report_task_budget', 'ack_task_overrun',
  'assess_task_complexity',
  'list_my_tasks', 'search_tasks', 'update_task_status', 'report_progress',
  'request_approval', 'submit_task_feedback', 'create_task', 'get_project_info',
  // 站点联邦：派任务、看账本
  'get_federation_site', 'list_federation_peers', 'dispatch_federation_delegation',
  'list_federation_delegations', 'get_federation_delegation',
  'check_federation_peer_health',
  // 接入自检
  'whoami',
  // 个人代理最小面（对话 + 提醒是「日常真能用」的核心）
  'get_my_personal_agent', 'get_personal_agent_inbox',
  'personal_agent_chat', 'set_personal_agent_reminder',
  'list_personal_agent_reminders', 'cancel_personal_agent_reminder',
])

/** 协作编排常用件（名字均已核对存在） */
const STANDARD_EXTRA = new Set<string>([
  'complete_workflow_step', 'register_capabilities', 'broadcast_message',
  'collaboration_metrics', 'handoff_task', 'list_workflow_runs', 'get_workflow',
  'list_agents', 'claim_agent_task', 'update_agent_assignment',
  'list_recommended_tasks', 'send_agent_message', 'get_agent_messages',
  'get_agent_collaborators', 'orchestrate', 'get_orchestrator_status',
  'get_agent_health', 'list_security_events', 'get_agent_inbox',
  'discover_agents', 'self_register_agent', 'heartbeat_agent',
])

const ALL_TOOLS: Tool[] = [
  ...toolsPart1,
  ...toolsPart2,
  ...toolsPart3,
  ...toolsPart4,
  ...toolsPart5,
  ...toolsPart6,
]

export function resolveToolset(raw?: string | null): Toolset {
  const value = String(raw || '').trim().toLowerCase()
  if (value === 'all' || value === 'full' || value === 'everything') return 'all'
  if (value === 'standard' || value === 'std') return 'standard'
  return 'core'
}

function allowedNames(toolset: Toolset): Set<string> | null {
  if (toolset === 'all') return null // 全部允许
  if (toolset === 'standard') return new Set([...CORE_TOOLS, ...STANDARD_EXTRA])
  return new Set(CORE_TOOLS)
}

/** 暴露给模型的工具列表（按工具集裁剪；清单里不存在的名字自动忽略） */
export function visibleTools(toolset: Toolset): Tool[] {
  const allowed = allowedNames(toolset)
  if (!allowed) return ALL_TOOLS
  return ALL_TOOLS.filter((t) => allowed.has(t.name))
}

/** 某工具是否属于当前工具集 */
export function isToolAllowed(toolset: Toolset, name: string): boolean {
  const allowed = allowedNames(toolset)
  return !allowed || allowed.has(name)
}

/** 工具集摘要（给 list_tools 说明与拒绝提示共用） */
export function toolsetSummary(toolset: Toolset): string {
  const visible = visibleTools(toolset).length
  return `${toolset}: ${visible}/${ALL_TOOLS.length} 个工具已暴露。` +
    '如需更多，设置环境变量 TODO_MCP_TOOLSET=standard 或 all。'
}

/** 被当前工具集隐藏的工具名（拒绝提示里给用户看「哪些没开」） */
export function hiddenToolCount(toolset: Toolset): number {
  return ALL_TOOLS.length - visibleTools(toolset).length
}

export const ALL_TOOL_NAMES = ALL_TOOLS.map((t) => t.name)
