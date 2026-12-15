import type { HandlerMap } from './types.js';

function siteLabel(site: any): string {
  return `${site?.site_name || 'site'} (${site?.site_id || '?'})${site?.site_url ? ` @ ${site.site_url}` : ''}`;
}

function peerLabel(peer: any): string {
  return `${peer?.peer_name || 'peer'} #${peer?.id} [${peer?.status}]${peer?.peer_url ? ` → ${peer.peer_url}` : ''}`;
}

export const federationHandlers: HandlerMap = {
  'whoami': async (_args, ctx) => {
    const { user, site } = await ctx.apiClient.whoami();
    const u: any = user || {};
    const siteInfo: any = site || {};
    const lines = [
      `连接正常：当前登录 ${u.username || u.email || u.name || '#' + (u.id ?? '?')}` +
        `${u.role ? ` · 角色 ${u.role}` : ''}`,
      siteInfo.site_id
        ? `本站点：${siteInfo.site_name || 'site'}（${siteInfo.site_id}）` +
          `${siteInfo.site_url ? ' @ ' + siteInfo.site_url : ' · site_url 未配置（对端无法回调）'}`
        : '站点身份：未初始化或不可读',
      '工具集：TODO_MCP_TOOLSET=core|standard|all（默认 core）',
      '提示：本平台是 stdio MCP，客户端用 command+args 别填 URL；令牌请走 env 不要放命令行参数',
    ];
    return ctx.toToolResponse(lines.join('\n'), { user, site });
  },

  'get_federation_site': async (_args, ctx) => {
    const site = await ctx.apiClient.getFederationSite();
    const lines = [
      `Federation site: ${siteLabel(site)}`,
      `enabled: ${site?.enabled} · version: ${site?.federation_version ?? '1'} · site key set: ${site?.has_site_key}`,
      site?.site_url
        ? 'Peers reach this instance at the URL above; if it is empty, set FEDERATION_SITE_URL or update it before pairing.'
        : 'site_url is empty — peers cannot call back until it is set (FEDERATION_SITE_URL).',
    ];
    return ctx.toToolResponse(lines.join('\n'), site);
  },

  'list_federation_peers': async (_args, ctx) => {
    const result = await ctx.apiClient.listFederationPeers();
    const items = result?.items || [];
    const lines = [
      `Peers: ${result?.count ?? items.length} total, ${result?.active ?? 0} active`,
      ...items.map((p: any) =>
        `  - ${peerLabel(p)} · capabilities: ${(p.capabilities || []).join(', ') || 'none'}` +
        ` · last seen: ${p.last_seen_at || 'never'} · keys: inbound=${p.has_peer_key} outbound=${p.has_remote_key}`),
    ];
    return ctx.toToolResponse(lines.join('\n'), result);
  },

  'create_federation_peer': async (args, ctx) => {
    const peer = await ctx.apiClient.createFederationPeer(args);
    const lines = [
      `Registered peer ${peerLabel(peer)}`,
      peer?.inbound_key
        ? `inbound_key (shown ONCE — copy it to the peer now): ${peer.inbound_key}`
        : 'no inbound_key returned',
      peer?.status === 'pending'
        ? 'Pairing is pending: the peer must POST /federation/handshake with its own site key, or you can set remote_inbound_key to activate it.'
        : 'Pairing is active.',
    ];
    return ctx.toToolResponse(lines.join('\n'), peer);
  },

  'update_federation_peer': async (args, ctx) => {
    const { peer_id, ...rest } = args || {};
    const peer = await ctx.apiClient.updateFederationPeer(peer_id, rest);
    const changed = Object.keys(rest).filter((k) => (rest as any)[k] !== undefined);
    return ctx.toToolResponse(
      `Updated peer ${peerLabel(peer)} — fields: ${changed.join(', ') || 'none'}`, peer);
  },

  'revoke_federation_peer': async (args, ctx) => {
    const peer = await ctx.apiClient.revokeFederationPeer(args.peer_id, args.workspace_id);
    return ctx.toToolResponse(
      `Revoked peer ${peerLabel(peer)} — inbound signed calls are now rejected.`, peer);
  },

  'dispatch_federation_delegation': async (args, ctx) => {
    const { peer_id, ...rest } = args || {};
    const delegation = await ctx.apiClient.dispatchFederationDelegation(peer_id, rest);
    const lines = [
      `Delegation ${delegation?.delegation_id} dispatched to peer #${peer_id} — status: ${delegation?.status}`,
      delegation?.local_task_id
        ? `Result will be written back to your task #${delegation.local_task_id}.`
        : 'No local_task_id — the result lives only in the delegation ledger.',
      `Window: until ${delegation?.expires_at || 'n/a'} (then sweep marks it timeout).`,
    ];
    return ctx.toToolResponse(lines.join('\n'), delegation);
  },

  'check_federation_peer_health': async (args, ctx) => {
    const health = await ctx.apiClient.checkFederationPeerHealth(args.peer_id);
    const lines = [
      `Peer #${health.peer_id} (${health.peer_url})`,
      `reachable: ${health.reachable} · trusted: ${health.trusted}` +
        `${health.site_id_mismatch ? ' · SITE ID CHANGED' : ''}`,
      `hint: ${health.hint}`,
    ];
    return ctx.toToolResponse(lines.join('\n'), health);
  },

  'list_federation_delegations': async (args, ctx) => {
    const result = await ctx.apiClient.listFederationDelegations(args || {});
    const items = result?.items || [];
    const lines = [
      `Delegations: ${result?.count ?? items.length}`,
      ...items.map((d: any) =>
        `  - ${d.delegation_id} [${d.status}] → ${d.peer_site_id}: ${d.title}` +
        `${d.local_task_id ? ` (local task #${d.local_task_id})` : ''}` +
        `${d.finished_at ? ` · finished ${d.finished_at}` : ''}`),
    ];
    return ctx.toToolResponse(lines.join('\n'), result);
  },

  'get_federation_delegation': async (args, ctx) => {
    const d = await ctx.apiClient.getFederationDelegation(args.delegation_id);
    const outcome = d?.outcome && Object.keys(d.outcome).length
      ? JSON.stringify(d.outcome).slice(0, 400)
      : '(none)';
    const lines = [
      `Delegation ${d?.delegation_id} [${d?.status}]`,
      `peer: ${d?.peer_site_id} · title: ${d?.title}`,
      d?.local_task_id ? `local task: #${d.local_task_id}` : 'local task: none',
      `dispatched: ${d?.dispatched_at || 'n/a'} · accepted: ${d?.accepted_at || 'n/a'} · finished: ${d?.finished_at || 'n/a'} · expires: ${d?.expires_at || 'n/a'} · attempts: ${d?.attempts ?? 0}`,
      `outcome: ${outcome}`,
    ];
    return ctx.toToolResponse(lines.join('\n'), d);
  },

  'cancel_federation_delegation': async (args, ctx) => {
    const d = await ctx.apiClient.cancelFederationDelegation(args.delegation_id, {
      workspace_id: args.workspace_id,
      reason: args.reason,
    });
    return ctx.toToolResponse(
      `Delegation ${d?.delegation_id} cancelled (status: ${d?.status}).`, d);
  },

  'sweep_federation_delegations': async (args, ctx) => {
    const result = await ctx.apiClient.sweepFederation({ workspace_id: args.workspace_id });
    return ctx.toToolResponse(
      `Federation sweep: ${result?.timed_out ?? 0} delegation(s) marked timeout.`, result);
  },
};
