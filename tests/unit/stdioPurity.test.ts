/**
 * stdio MCP 协议纯净性回归。
 *
 * stdio MCP 用 stdout 传 JSON-RPC。任何 console.log / console.info 写进 stdout
 * 都会污染协议流，客户端解析第一行非 JSON 就可能直接报错、连不上。
 * 这里用真实子进程做端到端验证：initialize + tools/list 时 stdout 只能有 JSON。
 */
import { describe, expect, it } from 'vitest'
import { spawn } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(here, '..', '..')
const entry = join(repoRoot, 'lib', 'index.js')

function runStdio(env: Record<string, string>, requests: object[], waitMs = 4000): Promise<{
  stdoutLines: string[]
  stderr: string
}> {
  return new Promise((resolve) => {
    const proc = spawn(process.execPath, [entry], {
      env: { ...process.env, ...env },
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    proc.stdout.on('data', (d) => { stdout += d.toString() })
    proc.stderr.on('data', (d) => { stderr += d.toString() })
    setTimeout(() => {
      requests.forEach((r) => proc.stdin.write(JSON.stringify(r) + '\n'))
    }, 1500)
    setTimeout(() => {
      proc.kill()
      resolve({ stdoutLines: stdout.split('\n').filter((l) => l.trim()), stderr })
    }, waitMs)
  })
}

describe('stdio transport purity', () => {
  it('stdout carries only JSON-RPC frames', async () => {
    const init = {
      jsonrpc: '2.0', id: 1, method: 'initialize',
      params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 't', version: '1' } },
    }
    const listTools = { jsonrpc: '2.0', id: 2, method: 'tools/list' }
    const { stdoutLines, stderr } = await runStdio(
      { TODO_API_TOKEN: 'test-token', TODO_API_BASE_URL: 'http://127.0.0.1:1/todo-for-ai/api/v1',
        TODO_MCP_TOOLSET: 'core' },
      [init, listTools],
    )

    // 每一行都必须是 JSON（不能有启动噪声混进协议流）
    for (const line of stdoutLines) {
      expect(() => JSON.parse(line)).not.toThrow()
    }

    const frames = stdoutLines.map((l) => JSON.parse(l))
    const initResp = frames.find((f) => f.id === 1)
    const toolsResp = frames.find((f) => f.id === 2)
    expect(initResp?.result?.protocolVersion).toBeTruthy()
    expect(Array.isArray(toolsResp?.result?.tools)).toBe(true)
    expect(toolsResp!.result.tools.length).toBeLessThan(60) // core 工具集已裁剪

    // 启动/配置日志走 stderr，不出现在 stdout
    expect(stderr.length).toBeGreaterThan(0)
  }, 20000)
})
