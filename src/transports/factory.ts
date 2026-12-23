import { BaseTransport } from './base.js';
import { StdioTransport } from './stdio.js';
import { HttpTransport } from './http.js';
import { TodoConfig } from '../types.js';
import { logger } from '../logger.js';

/**
 * Factory for creating transport instances based on configuration.
 *
 * transport=stdio / auto -> stdio (default; Claude Code / Codex / Cursor 等本地客户端)
 * transport=http -> Streamable HTTP（todo-for-ai-mcp 自身即唯一 MCP 入口，
 * 不再依赖 api-server 的 /mcp/call 网关）
 */
export class TransportFactory {
  static create(config: TodoConfig): BaseTransport {
    const requested = config.transport || 'auto';
    const transportType = requested === 'http' ? 'http' : 'stdio';

    logger.info('[TRANSPORT_FACTORY] Creating transport', {
      requested,
      transport: transportType,
      processId: process.pid,
      httpPort: transportType === 'http' ? config.httpPort : undefined,
      httpHost: transportType === 'http' ? config.httpHost : undefined,
    });

    if (transportType === 'http') {
      return new HttpTransport({
        port: config.httpPort,
        host: config.httpHost,
        sessionTimeout: config.sessionTimeout,
        enableDnsRebindingProtection: config.enableDnsRebindingProtection,
        allowedOrigins: config.allowedOrigins,
        maxConnections: config.maxConnections,
      });
    }

    return new StdioTransport();
  }
}
