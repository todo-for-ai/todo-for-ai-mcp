/**
 * Personal Agent：api-client 方法端点断言 + handler 响应整形。
 */

import { describe, expect, it, vi } from 'vitest';

import * as personalMethods from '../../src/api-client/personal-methods.js';
import { personalHandlers } from '../../src/handlers/personal-handlers.js';
import { toToolResponse } from '../../src/handlers/response.js';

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
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')),
    unwrapApiData: (payload: any) => (payload && typeof payload === 'object' && 'data' in payload ? payload.data : payload),
    config: {},
  } as any;
  return { helpers, client };
}

describe('personal-methods endpoints', () => {
  it('getPersonalAgent: GET agents/personal(带 workspace_id)', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.getPersonalAgent(helpers, { workspace_id: 7 });
    expect(client.get).toHaveBeenCalledWith('agents/personal', { params: { workspace_id: 7 } });
  });

  it('updatePersonalAgent: PUT agents/personal 且剥离空字段', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.updatePersonalAgent(helpers, { display_name: '小艾', persona: undefined } as any);
    expect(client.put).toHaveBeenCalledWith('agents/personal', { display_name: '小艾' });
  });

  it('getPersonalAgentContext: GET context 带 query/memory_limit', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.getPersonalAgentContext(helpers, { query: '偏好', memory_limit: 5 });
    expect(client.get).toHaveBeenCalledWith('agents/personal/context', {
      params: { query: '偏好', memory_limit: 5 },
    });
  });

  it('getPersonalAgentInbox: GET inbox 带三个 limit', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.getPersonalAgentInbox(helpers, {
      message_limit: 5, delegation_limit: 3, assignment_limit: 2,
    });
    expect(client.get).toHaveBeenCalledWith('agents/personal/inbox', {
      params: { message_limit: 5, delegation_limit: 3, assignment_limit: 2 },
    });
  });

  it('messagePersonalAgent: POST message 透传 to_user_id/task_id', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.messagePersonalAgent(helpers, {
      content: 'hi', to_user_id: 3, task_id: 9,
    });
    expect(client.post).toHaveBeenCalledWith('agents/personal/message', {
      content: 'hi', to_user_id: 3, task_id: 9,
    });
  });

  it('listPersonalAgentMessages: GET messages 带过滤参数', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.listPersonalAgentMessages(helpers, {
      direction: 'incoming', unread_only: true, peer_user_id: 3, per_page: 10,
    });
    expect(client.get).toHaveBeenCalledWith('agents/personal/messages', {
      params: { direction: 'incoming', unread_only: true, peer_user_id: 3, per_page: 10 },
    });
  });

  it('readPersonalAgentMessages: POST messages/read', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.readPersonalAgentMessages(helpers, { message_ids: [4, 5] });
    expect(client.post).toHaveBeenCalledWith('agents/personal/messages/read', {
      message_ids: [4, 5],
    });
  });

  it('decidePersonalAgentDelegation: POST accept/decline 端点', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.decidePersonalAgentDelegation(helpers, {
      delegation_id: 12, decision: 'decline', note: '忙',
    });
    expect(client.post).toHaveBeenCalledWith('agents/personal/delegations/12/decline', { note: '忙' });
  });

  it('forgetPersonalAgentMemory: DELETE memories/<id>', async () => {
    const { helpers, client } = makeHelpers();
    await personalMethods.forgetPersonalAgentMemory(helpers, 5);
    expect(client.delete).toHaveBeenCalledWith('agents/personal/memories/5');
  });
});

function makeCtx(client: any) {
  return {
    apiClient: client,
    instanceId: 'test',
    toToolResponse,
  };
}

describe('personal handlers', () => {
  it('get_my_personal_agent 标注新建与人格', async () => {
    const client = {
      getPersonalAgent: vi.fn(async () => ({
        id: 1, user_id: 2, agent_id: 3, display_name: '小艾',
        workspace_id: 4, is_enabled: true, auto_accept_delegations: false,
        persona: '先结论后细节', agent: { id: 3, name: 'pa' }, created: true,
      })),
    };
    const result = await personalHandlers['get_my_personal_agent']({}, makeCtx(client) as any);
    const text = (result.content as any)[0].text;
    expect(text).toContain('newly provisioned');
    expect(text).toContain('先结论后细节');
    expect(text).toContain('agent #3');
  });

  it('get_personal_agent_inbox 汇总三类工作项', async () => {
    const client = {
      getPersonalAgentInbox: vi.fn(async () => ({
        unread_count: 2,
        messages: [{ id: 1, from_agent_id: 2, from_agent_name: '小艾', content: '在吗' }],
        pending_delegations: [{ id: 3, task_id: 9, task: { id: 9, title: '上线' } }],
        active_assignments: [{ id: 4, task_id: 9, task: { title: '上线' }, state: 'RUNNING' }],
        counts: { messages: 1, pending_delegations: 1, active_assignments: 1 },
      })),
    };
    const result = await personalHandlers['get_personal_agent_inbox']({}, makeCtx(client) as any);
    const text = (result.content as any)[0].text;
    expect(text).toContain('unread messages: 2');
    expect(text).toContain('delegation #3');
    expect(text).toContain('assignment #4');
  });

  it('message_personal_agent 返回投递目标', async () => {
    const client = {
      messagePersonalAgent: vi.fn(async () => ({ delivered: true, to_agent_id: 9, to_user_id: 8 })),
    };
    const result = await personalHandlers['message_personal_agent']({ content: 'hi' }, makeCtx(client) as any);
    expect((result.content as any)[0].text).toContain('Personal Agent #9');
  });

  it('decide_personal_agent_delegation 接受后提示 assignment', async () => {
    const client = {
      decidePersonalAgentDelegation: vi.fn(async () => ({
        id: 5, task_id: 6, status: 'accepted', assignment_id: 11,
      })),
    };
    const result = await personalHandlers['decide_personal_agent_delegation'](
      { delegation_id: 5, decision: 'accept' }, makeCtx(client) as any,
    );
    expect(client.decidePersonalAgentDelegation).toHaveBeenCalledWith({
      delegation_id: 5, decision: 'accept', note: undefined,
    });
    expect((result.content as any)[0].text).toContain('assignment #11');
  });

  it('list_personal_agent_messages 汇总未读与预览', async () => {
    const client = {
      listPersonalAgentMessages: vi.fn(async () => ({
        items: [{
          id: 1, from_agent_id: 2, to_agent_id: 3, from_agent_name: '小艾',
          to_agent_name: '小北', content: '部署脚本看下', unread: true,
          task: { id: 9, title: '上线' },
        }],
        pagination: { page: 1, per_page: 20, total: 1, has_prev: false, has_next: false },
        unread_count: 1,
      })),
    };
    const result = await personalHandlers['list_personal_agent_messages'](
      { direction: 'incoming' }, makeCtx(client) as any,
    );
    const text = (result.content as any)[0].text;
    expect(text).toContain('unread 1');
    expect(text).toContain('小艾');
    expect(text).toContain('部署脚本看下');
    expect(text).toContain('上线');
  });

  it('read_personal_agent_messages 校验必须给出选择条件', async () => {
    const client = { readPersonalAgentMessages: vi.fn() };
    await expect(
      personalHandlers['read_personal_agent_messages']({}, makeCtx(client) as any),
    ).rejects.toThrow('message_ids');
  });

  it('forget_personal_agent_memory 校验非法 ID', async () => {
    const client = { forgetPersonalAgentMemory: vi.fn() };
    await expect(
      personalHandlers['forget_personal_agent_memory']({ memory_id: 'abc' }, makeCtx(client) as any),
    ).rejects.toThrow('memory_id');
  });
});
