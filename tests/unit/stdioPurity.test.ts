/**
 * stdio MCP 协议纯净性回归。
 *
 * stdio MCP 用 stdout 传 JSON-RPC。任何 console.log / console.info 写进 stdout
 * 都会污染协议流，客户端解析第一行非 JSON 就可能直接报错、连不上。
 * 这里用真实子进程做端到端验证：initialize + tools/list 时 stdout 只能有 JSON。
 */
import { describe, expect, it } from 'vitest'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(here, '..', '..')
const entry = join(repoRoot, 'lib', 'index.js')

/**
 * 被测对象是**构建产物**（用户真实运行的是 lib/index.js，不是 src）。
 * 新克隆 / CI 只跑 `npm ci && npm test` 时 lib 并不存在，此前这个用例会以
 * 「spawn 不到文件 → stdout 为空 → protocolVersion undefined」失败，看起来
 * 像协议被污染，实际根本没跑起来。缺失时先构建一次，保证测的是真产物。
 */
function ensureBuilt(): void {
  if (existsSync(entry)) return
  const build = spawnSync('npm', ['run', 'build'], {
    cwd: repoRoot,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    timeout: 180000,
  })
  if (!existsSync(entry)) {
    throw new Error(
      `构建产物缺失且构建失败：${entry}\nstdout:\n${build.stdout}\nstderr:\n${build.stderr}`,
    )
  }
}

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
    ensureBuilt()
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
