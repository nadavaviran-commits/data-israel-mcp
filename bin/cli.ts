#!/usr/bin/env node

/**
 * CLI entry point for the Data Israel MCP server.
 * Run with: npx data-israel-mcp
 */

import { startServer } from '../src/index.js';

startServer().catch((error) => {
    console.error('Fatal error starting MCP server:', error);
    process.exit(1);
});
