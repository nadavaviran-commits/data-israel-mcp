/**
 * Data Israel MCP Server
 *
 * Exposes Israeli open data tools (data.gov.il + CBS) via the
 * Model Context Protocol over stdio transport.
 *
 * Run with: npx data-israel-mcp
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerDataGovTools } from './tools/datagov.js';
import { registerCbsTools } from './tools/cbs.js';

export async function startServer(): Promise<void> {
    const server = new McpServer({
        name: 'data-israel',
        version: '0.1.0',
    });

    // Register all 25 tools
    registerDataGovTools(server);
    registerCbsTools(server);

    // Connect via stdio
    const transport = new StdioServerTransport();
    await server.connect(transport);
}
