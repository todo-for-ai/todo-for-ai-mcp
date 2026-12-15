/**
 * whoami 接入自检回归：
 * - 走 auth_token：/auth/me 能拿到用户；
 * - 站点身份读不到时不崩，降级为 null；
 * - handler 输出含「连接正常」与工具集说明。
 */
import { describe, expect, it } from 'vitest'

import { federationHandlers } from '../../src/handlers/federation-handlers.js'
import { toToolResponse } from '../../src/handlers/response.js'

const baseCtx: any = {
  apiClient: {
    whoami: async () => ({
      user: { id: 1, username: 'guest', role: 'user' },
      site: { site_id: 'site_x', site_name: 'Todo4AI', site_url: null },
    }),
  },
  instanceId: 't',
  toToolResponse,
}

describe('whoami handler', () => {
  it('summarizes identity, site and toolset hints', async () => {
    const result = await federationHandlers['whoami']({}, baseCtx)
    const text = (result.content as any[])[0].text as string
    expect(text).toContain('连接正常')
    expect(text).toContain('guest')
    expect(text).toContain('site_x')
    expect(text).toContain('TODO_MCP_TOOLSET')
    expect(text).toContain('stdio')
  })

  it('degrades gracefully when site identity is unavailable', async () => {
    const ctx = { ...baseCtx, apiClient: { whoami: async () => ({
      user: { id: 2, username: 'neo' }, site: null,
    }) } }
    const result = await federationHandlers['whoami']({}, ctx)
    const text = (result.content as any[])[0].text as string
    expect(text).toContain('neo')
    expect(text).toContain('站点身份')
  })
})
