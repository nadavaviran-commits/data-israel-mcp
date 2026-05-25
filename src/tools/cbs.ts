/**
 * CBS (Central Bureau of Statistics) tools registered as MCP tools (9 tools)
 */

import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
    cbsApi,
    buildSeriesDataUrl,
    buildPriceIndexUrl,
    buildDictionaryUrl,
} from '../api/cbs-client.js';
import { textResult, errorResult } from '../utils.js';

export function registerCbsTools(server: McpServer): void {
    // 1. browseCbsCatalog
    server.tool(
        'browseCbsCatalog',
        'Browse the CBS statistical catalog hierarchy. Start with level 1 for top categories (population, economy, education), then drill deeper with levels 2-5.',
        {
            level: z.number().int().min(1).max(5).describe('Catalog hierarchy level (1=top categories, 2-5=deeper subcategories)'),
            subject: z.string().optional().describe('First-level category code (required for level 2+)'),
            language: z.enum(['he', 'en']).optional().describe('Response language (default: Hebrew)'),
            page: z.number().int().min(1).optional().describe('Page number (default 1)'),
            pageSize: z.number().int().min(1).max(1000).optional().describe('Items per page (default 100, max 1000)'),
        },
        async ({ level, subject, language, page, pageSize }) => {
            try {
                const result = await cbsApi.series.catalog({
                    id: level,
                    subject,
                    lang: language,
                    page,
                    pagesize: pageSize,
                });
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 2. browseCbsCatalogPath
    server.tool(
        'browseCbsCatalogPath',
        'Browse the CBS catalog by a specific hierarchical path (e.g., "2,1,1,2,379"). Use after discovering categories with browseCbsCatalog.',
        {
            path: z.string().describe('Comma-separated path codes (e.g., "2,1,1,2,379"). Get from browseCbsCatalog results.'),
            language: z.enum(['he', 'en']).optional().describe('Response language (default: Hebrew)'),
            page: z.number().int().min(1).optional().describe('Page number (default 1)'),
            pageSize: z.number().int().min(1).max(1000).optional().describe('Items per page (default 100, max 1000)'),
        },
        async ({ path, language, page, pageSize }) => {
            try {
                const result = await cbsApi.series.catalogByPath({
                    id: path,
                    lang: language,
                    page,
                    pagesize: pageSize,
                });
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 3. getCbsSeriesData
    server.tool(
        'getCbsSeriesData',
        'Get CBS time series data points by series ID. Returns historical values with dates. Supports date range filtering.',
        {
            seriesId: z.string().describe('Series code/ID (from catalog browsing)'),
            startPeriod: z.string().optional().describe('Start date in mm-yyyy format (e.g., "01-2020")'),
            endPeriod: z.string().optional().describe('End date in mm-yyyy format (e.g., "12-2024")'),
            last: z.number().int().min(1).max(500).optional().describe('Return only the N most recent data points'),
            language: z.enum(['he', 'en']).optional().describe('Response language (default: Hebrew)'),
        },
        async ({ seriesId, startPeriod, endPeriod, last, language }) => {
            try {
                const result = await cbsApi.series.data({
                    id: seriesId,
                    startPeriod,
                    endPeriod,
                    last,
                    lang: language,
                });
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 4. getCbsSeriesDataByPath
    server.tool(
        'getCbsSeriesDataByPath',
        'Get CBS time series data for all series under a catalog path. Returns multiple series with observations.',
        {
            path: z.string().describe('Comma-separated catalog path (e.g., "2,1,1,2,379"). Get from browseCbsCatalog results.'),
            startPeriod: z.string().optional().describe('Start date in mm-yyyy format (e.g., "01-2000")'),
            endPeriod: z.string().optional().describe('End date in mm-yyyy format (e.g., "12-2020")'),
            last: z.number().int().min(1).max(500).optional().describe('Return only the N most recent data points'),
            language: z.enum(['he', 'en']).optional().describe('Response language (default: Hebrew)'),
            page: z.number().int().min(1).optional().describe('Page number (default 1)'),
            pageSize: z.number().int().min(1).max(1000).optional().describe('Items per page (default 100, max 1000)'),
        },
        async ({ path, startPeriod, endPeriod, last, language, page, pageSize }) => {
            try {
                const result = await cbsApi.series.dataByPath({
                    id: path,
                    startPeriod,
                    endPeriod,
                    last,
                    lang: language,
                    page,
                    pagesize: pageSize,
                });
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 5. browseCbsPriceIndices
    server.tool(
        'browseCbsPriceIndices',
        'Browse CBS price index catalog. Use mode "chapters" for main categories (CPI, housing, food), "topics" for chapter drill-down, "indices" for specific index codes.',
        {
            mode: z.enum(['chapters', 'topics', 'indices']).describe('What to browse: "chapters" for main categories, "topics" for topics within a chapter, "indices" for index codes within a topic'),
            chapterId: z.string().optional().describe('Chapter ID (required when mode is "topics")'),
            subjectId: z.string().optional().describe('Subject/topic ID (required when mode is "indices")'),
            language: z.enum(['he', 'en']).optional().describe('Response language (default: Hebrew)'),
        },
        async ({ mode, chapterId, subjectId, language }) => {
            try {
                if (mode === 'chapters') {
                    const result = await cbsApi.priceIndex.catalog({ lang: language });
                    return textResult(result);
                }
                if (mode === 'topics') {
                    if (!chapterId) return errorResult(new Error('chapterId is required when mode is "topics"'));
                    const result = await cbsApi.priceIndex.chapter(chapterId, { lang: language });
                    return textResult(result);
                }
                // mode === 'indices'
                if (!subjectId) return errorResult(new Error('subjectId is required when mode is "indices"'));
                const result = await cbsApi.priceIndex.subject(subjectId, { lang: language });
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 6. getCbsPriceData
    server.tool(
        'getCbsPriceData',
        'Get CBS price index values over time. Returns historical index values with percentage changes.',
        {
            indexCode: z.string().describe('Price index code (from browseCbsPriceIndices with mode "indices")'),
            startPeriod: z.string().optional().describe('Start date in mm-yyyy format (e.g., "01-2020")'),
            endPeriod: z.string().optional().describe('End date in mm-yyyy format (e.g., "12-2024")'),
            last: z.number().int().min(1).max(500).optional().describe('Return only the N most recent values'),
            includeCoefficients: z.boolean().optional().describe('Include adjustment coefficients'),
            language: z.enum(['he', 'en']).optional().describe('Response language (default: Hebrew)'),
        },
        async ({ indexCode, startPeriod, endPeriod, last, includeCoefficients, language }) => {
            try {
                const result = await cbsApi.priceIndex.price({
                    id: indexCode,
                    startPeriod,
                    endPeriod,
                    last,
                    coef: includeCoefficients,
                    lang: language,
                });
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 7. calculateCbsPriceIndex
    server.tool(
        'calculateCbsPriceIndex',
        'Calculate CPI/price index adjustment between two dates. Answer questions like "how much would 100,000 NIS from 2015 be worth today?"',
        {
            indexCode: z.string().describe('Price index code (from browseCbsPriceIndices)'),
            startDate: z.string().describe('Start date in yyyy-mm-dd format'),
            endDate: z.string().describe('End date in yyyy-mm-dd format'),
            amount: z.number().optional().describe('Amount to adjust for inflation (e.g., 100000)'),
            language: z.enum(['he', 'en']).optional().describe('Response language (default: Hebrew)'),
        },
        async ({ indexCode, startDate, endDate, amount, language }) => {
            try {
                const result = await cbsApi.priceIndex.calculator({
                    id: indexCode,
                    startDate,
                    endDate,
                    sum: amount,
                    lang: language,
                });
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 8. searchCbsLocalities
    server.tool(
        'searchCbsLocalities',
        'Search Israeli localities (cities, towns, villages) from the CBS dictionary. Returns demographic data including population, district, and region.',
        {
            query: z.string().optional().describe('Search text for locality name (Hebrew or English)'),
            matchType: z.enum(['BEGINS_WITH', 'CONTAINS', 'EQUALS']).optional().describe('How to match the search text (default: CONTAINS)'),
            filter: z.string().optional().describe('Filter expression (e.g., "district=1" for Jerusalem district)'),
            page: z.number().int().min(1).optional().describe('Page number (default 1)'),
            pageSize: z.number().int().min(1).max(250).optional().describe('Items per page (default 100, max 250)'),
        },
        async ({ query, matchType, filter, page, pageSize }) => {
            try {
                const result = await cbsApi.dictionary.search('geo', 'localities', {
                    q: query,
                    string_match_type: matchType ?? 'CONTAINS',
                    filter,
                    page,
                    page_size: pageSize,
                    expand: true,
                });
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 9. generateCbsSourceUrl
    server.tool(
        'generateCbsSourceUrl',
        'Generate a CBS source URL for viewing statistical data directly. Supports series, price-index, and localities source types.',
        {
            sourceType: z.enum(['series', 'price-index', 'localities']),
            seriesId: z.string().optional().describe('Series code (required for sourceType "series")'),
            indexId: z.string().optional().describe('Price index code (required for sourceType "price-index")'),
            query: z.string().optional().describe('Search term (for localities)'),
            title: z.string().describe('Display title for the source link'),
        },
        async ({ sourceType, seriesId, indexId, query, title }) => {
            try {
                let url: string;
                switch (sourceType) {
                    case 'series':
                        url = buildSeriesDataUrl({ id: seriesId, lang: 'he' });
                        break;
                    case 'price-index':
                        url = buildPriceIndexUrl({ id: indexId, lang: 'he' });
                        break;
                    case 'localities':
                        url = buildDictionaryUrl({ q: query, lang: 'he' });
                        break;
                }
                return textResult({ url, title });
            } catch (error) {
                return errorResult(error);
            }
        },
    );
}
