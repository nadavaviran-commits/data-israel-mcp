/**
 * Shared utilities for the MCP server
 */

/**
 * Helper to format a successful MCP tool response
 */
export function textResult(data: unknown): { content: Array<{ type: 'text'; text: string }> } {
    return {
        content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
    };
}

/**
 * Helper to format an error MCP tool response
 */
export function errorResult(
    error: unknown,
): { content: Array<{ type: 'text'; text: string }>; isError: true } {
    const message = error instanceof Error ? error.message : String(error);
    return {
        content: [{ type: 'text' as const, text: `Error: ${message}` }],
        isError: true as const,
    };
}

/**
 * Sleep utility for retry logic
 */
export function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
