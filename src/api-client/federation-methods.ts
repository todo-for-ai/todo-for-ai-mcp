/**
 * Site federation API methods (cross-instance task hand-off).
 *
 * 这些工具让人或外部 Agent 管理「本实例与其他平台实例」的配对关系，
 * 并把任务交给对端站点执行、查询委托账本。跨站 HTTP 调用由对端平台的
 * 签名协议完成（见 api-server docs/SITE_FEDERATION.md）。
 */

import type {
  FederationSite,
  FederationPeer,
  FederationPeerListResult,
  FederationDelegation,
  FederationDelegationListResult,
  CreateFederationPeerArgs,
  UpdateFederationPeerArgs,
  DispatchFederationDelegationArgs,
  SweepFederationArgs,
} from '../types.js';
import type { MethodHelpers } from './context.js';
import { logger } from '../logger.js';

const BASE = 'federation';

export async function getFederationSite(helpers: MethodHelpers): Promise<FederationSite> {
  logger.info('[API_CLIENT] Getting federation site');
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`${BASE}/site`);
    return helpers.unwrapApiData<FederationSite>(response.data);
  }, 'getFederationSite');
}

export async function checkFederationPeerHealth(
  helpers: MethodHelpers,
  peerId: number,
): Promise<import('../types.js').FederationPeerHealth> {
  logger.info('[API_CLIENT] Checking federation peer health', { peer_id: peerId });
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`${BASE}/peers/${peerId}/health`);
    return helpers.unwrapApiData<import('../types.js').FederationPeerHealth>(response.data);
  }, 'checkFederationPeerHealth');
}

export async function listFederationPeers(helpers: MethodHelpers): Promise<FederationPeerListResult> {
  logger.info('[API_CLIENT] Listing federation peers');
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`${BASE}/peers`);
    return helpers.unwrapApiData<FederationPeerListResult>(response.data);
  }, 'listFederationPeers');
}

export async function createFederationPeer(
  helpers: MethodHelpers,
  args: CreateFederationPeerArgs,
): Promise<FederationPeer> {
  logger.info('[API_CLIENT] Creating federation peer');
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`${BASE}/peers`, {
      peer_name: args.peer_name,
      peer_url: args.peer_url,
      peer_site_id: args.peer_site_id,
      remote_inbound_key: args.remote_inbound_key,
      capabilities: args.capabilities,
      labels: args.labels,
      workspace_id: args.workspace_id,
    });
    return helpers.unwrapApiData<FederationPeer>(response.data);
  }, 'createFederationPeer');
}

export async function updateFederationPeer(
  helpers: MethodHelpers,
  peerId: number,
  args: UpdateFederationPeerArgs,
): Promise<FederationPeer> {
  logger.info('[API_CLIENT] Updating federation peer', { peer_id: peerId });
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.put(`${BASE}/peers/${peerId}`, {
      peer_name: args.peer_name,
      peer_url: args.peer_url,
      capabilities: args.capabilities,
      labels: args.labels,
      status: args.status,
      remote_inbound_key: args.remote_inbound_key,
      workspace_id: args.workspace_id,
    });
    return helpers.unwrapApiData<FederationPeer>(response.data);
  }, 'updateFederationPeer');
}

export async function revokeFederationPeer(
  helpers: MethodHelpers,
  peerId: number,
  workspaceId: number,
): Promise<FederationPeer> {
  logger.info('[API_CLIENT] Revoking federation peer', { peer_id: peerId });
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`${BASE}/peers/${peerId}/revoke`, {
      workspace_id: workspaceId,
    });
    return helpers.unwrapApiData<FederationPeer>(response.data);
  }, 'revokeFederationPeer');
}

export async function dispatchFederationDelegation(
  helpers: MethodHelpers,
  peerId: number,
  args: DispatchFederationDelegationArgs,
): Promise<FederationDelegation> {
  logger.info('[API_CLIENT] Dispatching federation delegation', { peer_id: peerId });
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`${BASE}/peers/${peerId}/delegations`, {
      title: args.title,
      workspace_id: args.workspace_id,
      instructions: args.instructions,
      local_task_id: args.local_task_id,
      required_capabilities: args.required_capabilities,
      placement: args.placement,
      payload: args.payload,
      dod: args.dod,
      lease_seconds: args.lease_seconds,
    });
    return helpers.unwrapApiData<FederationDelegation>(response.data);
  }, 'dispatchFederationDelegation');
}

export async function listFederationDelegations(
  helpers: MethodHelpers,
  args: { peer_id?: number; status?: string; limit?: number },
): Promise<FederationDelegationListResult> {
  logger.info('[API_CLIENT] Listing federation delegations');
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`${BASE}/delegations`, {
      params: helpers.compactParams({
        peer_id: args.peer_id,
        status: args.status,
        limit: args.limit,
      }),
    });
    return helpers.unwrapApiData<FederationDelegationListResult>(response.data);
  }, 'listFederationDelegations');
}

export async function getFederationDelegation(
  helpers: MethodHelpers,
  delegationId: string,
): Promise<FederationDelegation> {
  logger.info('[API_CLIENT] Getting federation delegation', { delegation_id: delegationId });
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.get(`${BASE}/delegations/${delegationId}`);
    return helpers.unwrapApiData<FederationDelegation>(response.data);
  }, 'getFederationDelegation');
}

export async function cancelFederationDelegation(
  helpers: MethodHelpers,
  delegationId: string,
  args: { workspace_id: number; reason?: string },
): Promise<FederationDelegation> {
  logger.info('[API_CLIENT] Cancelling federation delegation', { delegation_id: delegationId });
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(
      `${BASE}/delegations/${delegationId}/cancel`,
      { workspace_id: args.workspace_id, reason: args.reason },
    );
    return helpers.unwrapApiData<FederationDelegation>(response.data);
  }, 'cancelFederationDelegation');
}

export async function sweepFederation(
  helpers: MethodHelpers,
  args: SweepFederationArgs,
): Promise<{ timed_out: number }> {
  logger.info('[API_CLIENT] Sweeping federation delegations');
  return helpers.executeWithRetry(async () => {
    const response = await helpers.client.post(`${BASE}/sweep`, {
      workspace_id: args.workspace_id,
    });
    return helpers.unwrapApiData<{ timed_out: number }>(response.data);
  }, 'sweepFederation');
}
