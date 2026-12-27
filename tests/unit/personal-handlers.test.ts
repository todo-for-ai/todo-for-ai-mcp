/**
 * Personal Agent 对话与提醒（T5）：api-client 端点断言 + handler 整形 + 注册面。
 *
 * 覆盖：
 * - personal_agent_chat：带 conversation_id 续聊（URL + 参数透传），不带则新开会话；
 * - set_personal_agent_reminder：content/fire_at/repeat 透传，回包带 reminder id；
 * - 参数校验错误沿用本仓库既有口径（handler 抛 Error，由 server 层兜底成 isError）；
 * - 工具已注册进 tools 清单与 core 工具集（否则模型根本看不到）。
 */

import { describe, expect, it, vi } from 'vitest';

import * as personalMethods from '../../src/api-client/personal-methods.js';
import { personalHandlers } from '../../src/handlers/personal-handlers.js';
import { toToolResponse } from '../../src/handlers/response.js';
import { tools } from '../../src/tools.js';
import { visibleTools } from '../../src/toolset.js';

function makeHelpers() {
  const client = {
    get: vi.fn(async () => ({ data: { data: { ok: true } } })),
    post: vi.fn(async () => ({ data: { data: { ok: true } } })),
    put: vi.fn(async () => ({ data: { data: { ok: true } } })),
    delete: vi.fn(async () => ({ data: { data: { ok: true } } })),
  };
  const helpers = {
    client,
    executeWithRetry: (op: () => Promise<unknown>) => op(),
    compactParams: (params: Record<string, unknown>) =>
      Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
      ),
    unwrapApiData: (payload: any) =>
      payload && typeof payload === 'object' && 'data' in payload ? payload.data : payload,
    config: {},
  } as any;
  return { helpers, client };
}

const replyFixture = {
  conversation: { id: 17, title: '周末计划', kind: 'chat', message_count: 4 },
  user_message: { id: 41, conversation_id: 17, role: 'user', content: '周六去哪' },
  assistant_message: {
    id: 42, conversation_id: 17, role: 'assistant', content: '去爬山吧，天气不错。',
    model: 'claude-sonnet-5-5',
  },
};

describe('personal_agent_chat endpoint', () => {
  it('带 conversation_id 续聊：POST agents/personal/chat 且把 id 透传', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.sendPersonalAgentChat(helpers, {
      text: '那带谁', conversation_id: 17,
    });
    expect(client.post).toHaveBeenCalledWith('agents/personal/chat', {
      text: '那带谁', conversation_id: 17,
    });
  });

  it('不带 conversation_id 时不报文，由后端新开会话', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.sendPersonalAgentChat(helpers, { text: '你好' });
    expect(client.post).toHaveBeenCalledWith('agents/personal/chat', { text: '你好' });
  });

  it('with_tools=false / attachments / metadata 一并透传', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.sendPersonalAgentChat(helpers, {
      text: '看看这张图',
      with_tools: false,
      attachments: [{ type: 'image', id: 9 }],
      metadata: { source: 'cli' },
    });
    expect(client.post).toHaveBeenCalledWith('agents/personal/chat', {
      text: '看看这张图',
      attachments: [{ type: 'image', id: 9 }],
      metadata: { source: 'cli' },
      with_tools: false,
    });
  });
});

describe('personal_agent_chat handler', () => {
  const ctxOf = (client: any) => ({
    apiClient: client,
    instanceId: 'test',
    toToolResponse,
  }) as any;

  it('回包摘要带上会话 id 与续聊提示', async () => {
    const client = { sendPersonalAgentChat: vi.fn(async () => replyFixture) };
    const result = await personalHandlers['personal_agent_chat'](
      { text: '周六去哪' }, ctxOf(client),
    );
    const text = (result.content as any)[0].text as string;
    expect(client.sendPersonalAgentChat).toHaveBeenCalledWith({ text: '周六去哪' });
    expect(text).toContain('conversation #17');
    expect(text).toContain('去爬山吧');
    expect(text).toContain('conversation_id=17');
  });

  it('空文本直接拒绝（不发请求）', async () => {
    const client = { sendPersonalAgentChat: vi.fn() };
    await expect(
      personalHandlers['personal_agent_chat']({ text: '   ' }, ctxOf(client)),
    ).rejects.toThrow('text is required');
    expect(client.sendPersonalAgentChat).not.toHaveBeenCalled();
  });

  it('conversation_id 非正整数拒绝', async () => {
    const client = { sendPersonalAgentChat: vi.fn() };
    await expect(
      personalHandlers['personal_agent_chat']({ text: 'hi', conversation_id: 'abc' }, ctxOf(client)),
    ).rejects.toThrow('conversation_id must be a positive integer');
    expect(client.sendPersonalAgentChat).not.toHaveBeenCalled();
  });

  it('字符串数字的 conversation_id 归一成整数再透传', async () => {
    const client = { sendPersonalAgentChat: vi.fn(async () => replyFixture) };
    await personalHandlers['personal_agent_chat']({ text: '继续', conversation_id: '17' }, ctxOf(client));
    expect(client.sendPersonalAgentChat).toHaveBeenCalledWith({ text: '继续', conversation_id: 17 });
  });
});

describe('set_personal_agent_reminder', () => {
  const ctxOf = (client: any) => ({
    apiClient: client,
    instanceId: 'test',
    toToolResponse,
  }) as any;

  it('content/fire_at/repeat 透传并返回提醒 id', async () => {
    const reminder = {
      id: 55, content: '看评审意见', fire_at: '2026-12-28T07:00:00Z',
      fire_at_local: '2026-12-28T15:00:00', status: 'pending', repeat: 'daily',
      seconds_left: 3600,
    };
    const client = { setPersonalAgentReminder: vi.fn(async () => reminder) };
    const result = await personalHandlers['set_personal_agent_reminder'](
      { content: '看评审意见', fire_at: '2026-12-28 15:00', repeat: 'daily' },
      ctxOf(client),
    );
    expect(client.setPersonalAgentReminder).toHaveBeenCalledWith({
      content: '看评审意见', fire_at: '2026-12-28 15:00', repeat: 'daily',
    });
    const text = (result.content as any)[0].text as string;
    expect(text).toContain('Reminder #55');
    expect(text).toContain('2026-12-28T15:00:00');
    expect(text).toContain('repeats daily');
  });

  it('endpoint：POST agents/personal/reminders 且剥离空字段', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.setPersonalAgentReminder(helpers, {
      content: '站会', fire_at: '09:30', repeat: undefined,
    });
    expect(client.post).toHaveBeenCalledWith('agents/personal/reminders', {
      content: '站会', fire_at: '09:30',
    });
  });

  it('缺少 content / fire_at 时拒绝', async () => {
    const client = { setPersonalAgentReminder: vi.fn() };
    await expect(
      personalHandlers['set_personal_agent_reminder']({ fire_at: '15:00' }, ctxOf(client)),
    ).rejects.toThrow('content is required');
    await expect(
      personalHandlers['set_personal_agent_reminder']({ content: 'x' }, ctxOf(client)),
    ).rejects.toThrow('fire_at is required');
    expect(client.setPersonalAgentReminder).not.toHaveBeenCalled();
  });

  it('repeat 只接受 none/daily', async () => {
    const client = { setPersonalAgentReminder: vi.fn() };
    await expect(
      personalHandlers['set_personal_agent_reminder'](
        { content: 'x', fire_at: '15:00', repeat: 'weekly' }, ctxOf(client)),
    ).rejects.toThrow('repeat must be "none" or "daily"');
    expect(client.setPersonalAgentReminder).not.toHaveBeenCalled();
  });
});

describe('reminder list / cancel', () => {
  const ctxOf = (client: any) => ({
    apiClient: client,
    instanceId: 'test',
    toToolResponse,
  }) as any;

  it('list：GET agents/personal/reminders 带 include_fired/limit', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.listPersonalAgentReminders(helpers, { include_fired: true, limit: 5 });
    expect(client.get).toHaveBeenCalledWith('agents/personal/reminders', {
      params: { include_fired: true, limit: 5 },
    });
  });

  it('list handler：逐条渲染状态与本地时间', async () => {
    const client = {
      listPersonalAgentReminders: vi.fn(async () => ({
        total: 1, just_fired: 0,
        items: [{
          id: 3, status: 'pending', fire_at_local: '2026-12-28T15:00:00',
          repeat: 'none', content: '看评审意见',
        }],
      })),
    };
    const result = await personalHandlers['list_personal_agent_reminders']({}, ctxOf(client));
    const text = (result.content as any)[0].text as string;
    expect(text).toContain('#3 [pending] 2026-12-28T15:00:00');
    expect(text).toContain('看评审意见');
  });

  it('cancel：POST reminders/<id>/cancel', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.cancelPersonalAgentReminder(helpers, 8);
    expect(client.post).toHaveBeenCalledWith('agents/personal/reminders/8/cancel');
  });

  it('cancel handler 校验非法 id', async () => {
    const client = { cancelPersonalAgentReminder: vi.fn() };
    await expect(
      personalHandlers['cancel_personal_agent_reminder']({ reminder_id: -1 }, ctxOf(client)),
    ).rejects.toThrow('reminder_id must be a positive integer');
    expect(client.cancelPersonalAgentReminder).not.toHaveBeenCalled();
  });
});

describe('工具注册面', () => {
  const names = tools.map((t) => t.name);

  it('四个新工具都在工具清单里', () => {
    for (const name of [
      'personal_agent_chat', 'set_personal_agent_reminder',
      'list_personal_agent_reminders', 'cancel_personal_agent_reminder',
    ]) {
      expect(names).toContain(name);
      expect(Object.keys(personalHandlers)).toContain(name);
    }
  });

  it('默认 core 工具集就能看到对话与提醒（否则模型根本调不到）', () => {
    const core = visibleTools('core').map((t) => t.name);
    expect(core).toContain('personal_agent_chat');
    expect(core).toContain('set_personal_agent_reminder');
    expect(core.length).toBeLessThan(60);
  });

  it('personal_agent_chat 的 schema 把 conversation_id 标成可续聊', () => {
    const tool = tools.find((t) => t.name === 'personal_agent_chat')!;
    const props = (tool.inputSchema as any).properties;
    expect(props.conversation_id.type).toBe('integer');
    expect(props.text.type).toBe('string');
    expect((tool.inputSchema as any).required).toEqual(['text']);
  });

  it('set_personal_agent_reminder 的 repeat 枚举只有 none/daily', () => {
    const tool = tools.find((t) => t.name === 'set_personal_agent_reminder')!;
    const props = (tool.inputSchema as any).properties;
    expect(props.repeat.enum).toEqual(['none', 'daily']);
    expect((tool.inputSchema as any).required).toEqual(['content', 'fire_at']);
  });
});
