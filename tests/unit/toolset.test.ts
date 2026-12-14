/**
 * MCP 工具分级加载回归（借鉴 claude-task-master 的 TASK_MASTER_TOOLS）。
 *
 * 269 个工具全量暴露会吃掉上下文、提高选错概率。默认 core（20 个），
 * 未启用工具的调用必须给出可操作的启用提示，而不是「未知工具」。
 */
import { describe, expect, it } from 'vitest'

import {
  ALL_TOOL_NAMES,
  isToolAllowed,
  resolveToolset,
  toolsetSummary,
  visibleTools,
} from '../../src/toolset.js'

describe('resolveToolset', () => {
  it('defaults to core', () => {
    expect(resolveToolset(undefined)).toBe('core')
    expect(resolveToolset('')).toBe('core')
    expect(resolveToolset('weird')).toBe('core')
  })

  it('accepts standard and all aliases', () => {
    expect(resolveToolset('standard')).toBe('standard')
    expect(resolveToolset('std')).toBe('standard')
    expect(resolveToolset('ALL')).toBe('all')
    expect(resolveToolset('full')).toBe('all')
  })
})

describe('visibleTools', () => {
  it('core exposes the execution loop + federation dispatch', () => {
    const names = visibleTools('core').map((t) => t.name)
    for (const required of [
      'list_my_tasks', 'update_task_status', 'report_progress', 'submit_task_feedback',
      'dispatch_federation_delegation', 'check_federation_peer_health',
      'assess_task_complexity',
    ]) {
      expect(names).toContain(required)
    }
    // 分析类工具不应出现在 core 里
    expect(names).not.toContain('get_experiences_scatter')
    expect(names.length).toBeLessThan(60)
  })

  it('standard is a superset of core', () => {
    const core = new Set(visibleTools('core').map((t) => t.name))
    const std = new Set(visibleTools('standard').map((t) => t.name))
    for (const name of core) expect(std.has(name)).toBe(true)
    expect(std.size).toBeGreaterThan(core.size)
    expect(std.has('orchestrate')).toBe(true)
  })

  it('all exposes every defined tool', () => {
    expect(visibleTools('all').length).toBe(ALL_TOOL_NAMES.length)
  })
})

describe('isToolAllowed', () => {
  it('rejects a hidden tool under core but allows it under all', () => {
    const hidden = ALL_TOOL_NAMES.find((n) => !visibleTools('core').some((t) => t.name === n))
    expect(hidden).toBeTruthy()
    expect(isToolAllowed('core', hidden!)).toBe(false)
    expect(isToolAllowed('all', hidden!)).toBe(true)
  })
})

describe('toolsetSummary', () => {
  it('tells the user how to enable more', () => {
    const summary = toolsetSummary('core')
    expect(summary).toContain('TODO_MCP_TOOLSET')
    expect(summary).toContain('/')
  })
})
