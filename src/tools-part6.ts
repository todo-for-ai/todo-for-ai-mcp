/**
 * MCP tool definitions for todo-for-ai - part 6: site federation.
 *
 * 站点联邦让「另一个平台实例」（另一机房/另一云/合作方/某人笔记本）
 * 与本实例配对后互相派任务。这些工具面向发起方：管理配对、派出委托、
 * 查询账本与撤回/重投；对端的接收与结果回报走签名 API，不是 MCP。
 */

import { Tool } from '@modelcontextprotocol/sdk/types.js';

export const toolsPart6: Tool[] = [
  {
    name: 'whoami',
    description: 'Connection and identity self-check: verifies the API token works, shows who you are, which site this is, and the current toolset. Use this first when a client was just wired up and you want to confirm the integration works.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'get_federation_site',
    description: 'Get this instance\'s federation identity (site_id, name, public URL). The identity is provisioned automatically on first call and is what peers use to address this platform.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_federation_peers',
    description: 'List paired platform instances (peers). Shows status (pending/active/revoked), capabilities, labels and last-seen time. Secrets are never returned.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'create_federation_peer',
    description: 'Register another platform instance as a peer. Returns the inbound_key that peer must use when calling this instance — it is shown exactly once, so copy it to the peer\'s configuration immediately. If you already know the peer\'s own site key, pass remote_inbound_key to make the pairing active right away.',
    inputSchema: {
      type: 'object',
      properties: {
        peer_name: { type: 'string', description: 'Display name of the peer instance' },
        peer_url: { type: 'string', description: 'Base URL of the peer platform, e.g. https://b.example.com (no /todo-for-ai/api/v1 suffix)' },
        peer_site_id: { type: 'string', description: 'Peer site_id if already known (optional)' },
        remote_inbound_key: { type: 'string', description: 'The peer\'s own site key (it signs outbound calls with it). Omit to leave the pairing pending until the peer handshakes.' },
        capabilities: { type: 'array', items: { type: 'string' }, description: 'Peer capabilities (task types it can take)' },
        labels: { type: 'object', description: 'Peer labels, e.g. {"region":"cn-east","gpu":"a100"}' },
        workspace_id: { type: 'integer', description: 'Organization (workspace) ID on this instance — must be manageable by you' },
      },
      required: ['peer_name', 'peer_url', 'workspace_id'],
    },
  },
  {
    name: 'update_federation_peer',
    description: 'Update a peer: name, URL, capabilities, labels, status (active/revoked), or the key it gave you. Use status=active to re-enable after revocation.',
    inputSchema: {
      type: 'object',
      properties: {
        peer_id: { type: 'integer', description: 'Peer id from list_federation_peers' },
        workspace_id: { type: 'integer', description: 'Organization ID you can manage' },
        peer_name: { type: 'string' },
        peer_url: { type: 'string' },
        capabilities: { type: 'array', items: { type: 'string' } },
        labels: { type: 'object' },
        status: { type: 'string', enum: ['active', 'revoked'] },
        remote_inbound_key: { type: 'string', description: 'Key the peer gave you for outbound signing' },
      },
      required: ['peer_id', 'workspace_id'],
    },
  },
  {
    name: 'revoke_federation_peer',
    description: 'Revoke trust with a peer. Inbound signed calls from it are rejected immediately; outbound delegation to it stops.',
    inputSchema: {
      type: 'object',
      properties: {
        peer_id: { type: 'integer' },
        workspace_id: { type: 'integer' },
      },
      required: ['peer_id', 'workspace_id'],
    },
  },
  {
    name: 'dispatch_federation_delegation',
    description: 'Hand a task snapshot to a paired peer instance. The peer creates a local task (tagged with the delegation id) and its own Agents pick it up. Pass local_task_id to have the result written back into one of your tasks when the peer reports. Requires the deadline until the peer\'s site URL is reachable from this platform.',
    inputSchema: {
      type: 'object',
      properties: {
        peer_id: { type: 'integer', description: 'Target peer id' },
        workspace_id: { type: 'integer' },
        title: { type: 'string', description: 'Task title shown to the peer' },
        instructions: { type: 'string', description: 'Full instructions (Markdown/plain)' },
        local_task_id: { type: 'integer', description: 'Your task id to receive the result' },
        required_capabilities: { type: 'array', items: { type: 'string' } },
        placement: { type: 'object', description: 'Placement constraints for the peer\'s nodes, e.g. {"region":"cn-east"}' },
        payload: { type: 'object', description: 'Structured context passed with the task' },
        dod: { type: 'array', items: { type: 'object' }, description: 'DoD criteria the peer\'s execution must satisfy' },
        lease_seconds: { type: 'integer', description: 'Execution window before the delegation is considered timed-out (default 3600)' },
      },
      required: ['peer_id', 'workspace_id', 'title'],
    },
  },
  {
    name: 'check_federation_peer_health',
    description: 'Probe whether a paired site is reachable and whether it still accepts our signature, without creating any work. Returns reachable / trusted / hint, and flags when the peer has been reinstalled (site id changed).',
    inputSchema: {
      type: 'object',
      properties: {
        peer_id: { type: 'integer', description: 'Peer id from list_federation_peers' },
      },
      required: ['peer_id'],
    },
  },
  {
    name: 'list_federation_delegations',
    description: 'List cross-site delegations (the ledger) with status: dispatched/accepted/succeeded/failed/rejected/timeout/cancelled. Filter by peer or status.',
    inputSchema: {
      type: 'object',
      properties: {
        peer_id: { type: 'integer' },
        status: { type: 'string' },
        limit: { type: 'integer', description: 'Max items (1-200, default 50)' },
      },
    },
  },
  {
    name: 'get_federation_delegation',
    description: 'Get one cross-site delegation: status, timing, the outcome payload the peer reported, and which local task it feeds.',
    inputSchema: {
      type: 'object',
      properties: { delegation_id: { type: 'string' } },

    },
  },
  {
    name: 'cancel_federation_delegation',
    description: 'Withdraw a delegation that has not finished yet (dispatched or accepted). Terminal delegations cannot be cancelled.',
    inputSchema: {
      type: 'object',
      properties: {
        delegation_id: { type: 'string' },
        workspace_id: { type: 'integer' },
        reason: { type: 'string' },
      },
      required: ['delegation_id', 'workspace_id'],
    },
  },
  {
    name: 'sweep_federation_delegations',
    description: 'Mark delegations whose execution window has passed as timed-out (also runs as part of the global orchestrator cycle). Returns how many were marked.',
    inputSchema: {
      type: 'object',
      properties: { workspace_id: { type: 'integer' } },
      required: ['workspace_id'],
    },
  },
];
