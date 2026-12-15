/**
 * MCP tool definitions for todo-for-ai.
 *
 * Tool definitions are split across four files for maintainability:
 *   tools-part1.ts - core task & agent tools
 *   tools-part2.ts - workflow, productivity & analytics tools
 *   tools-part3.ts - agent health, experience & collaboration tools
 *   tools-part4.ts - sandbox, conflict & orchestration tools
 *   tools-part5.ts - personal agent (profile, memory, messaging, delegation)
 *   tools-part6.ts - site federation (peers, delegations)
 */

import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { toolsPart1 } from './tools-part1.js';
import { toolsPart2 } from './tools-part2.js';
import { toolsPart3 } from './tools-part3.js';
import { toolsPart4 } from './tools-part4.js';
import { toolsPart5 } from './tools-part5.js';
import { toolsPart6 } from './tools-part6.js';

export const tools: Tool[] = [
  ...toolsPart1,
  ...toolsPart2,
  ...toolsPart3,
  ...toolsPart4,
  ...toolsPart5,
  ...toolsPart6,
];
