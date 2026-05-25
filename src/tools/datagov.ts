/**
 * Data.gov.il tools registered as MCP tools (16 tools)
 */

import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
    dataGovApi,
    buildDatasetPortalUrl,
    buildResourcePortalUrl,
} from '../api/datagov-client.js';
import { textResult, errorResult } from '../utils.js';

export function registerDataGovTools(server: McpServer): void {
    // 1. searchDatasets
    server.tool(
        'searchDatasets',
        'Search for datasets on data.gov.il by query, organization, or tag. Use short 1-2 keyword queries for best results.',
        {
            query: z.string().describe('Search query (e.g., "transport", "education", "health")'),
            organization: z.string().optional().describe('Filter by organization ID'),
            tag: z.string().optional().describe('Filter by tag name'),
            limit: z.number().int().min(1).max(100).optional().describe('Number of results to return (default 10)'),
        },
        async ({ query, organization, tag, limit }) => {
            try {
                let q = query;
                if (organization) q += ` organization:${organization}`;
                if (tag) q += ` tags:${tag}`;
                const result = await dataGovApi.dataset.search({ q, rows: limit ?? 10, start: 0 });
                return textResult({ count: result.count, datasets: result.results });
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 2. listAllDatasets
    server.tool(
        'listAllDatasets',
        'Get a list of all dataset IDs (names) available on data.gov.il.',
        {},
        async () => {
            try {
                const datasetIds = await dataGovApi.dataset.list();
                return textResult({ count: datasetIds.length, datasetIds });
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 3. getDatasetDetails
    server.tool(
        'getDatasetDetails',
        'Get full metadata for a specific dataset by ID or name, including resources, tags, and organization.',
        {
            id: z.string().describe('Dataset ID or name'),
        },
        async ({ id }) => {
            try {
                const result = await dataGovApi.dataset.show(id);
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 4. getDatasetActivity
    server.tool(
        'getDatasetActivity',
        'Get the activity stream (change history) of a specific dataset.',
        {
            id: z.string().describe('Dataset ID or name'),
            offset: z.number().int().min(0).optional().describe('Pagination offset'),
            limit: z.number().int().min(1).max(100).optional().describe('Maximum number of activities to return'),
        },
        async ({ id, offset, limit }) => {
            try {
                const result = await dataGovApi.dataset.activity(id, { offset, limit });
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 5. getDatasetSchema
    server.tool(
        'getDatasetSchema',
        'Get the metadata schema for a dataset type, showing available fields and their definitions.',
        {
            type: z.enum(['dataset', 'info']).optional().describe('Dataset type (default: "dataset")'),
        },
        async ({ type }) => {
            try {
                const result = await dataGovApi.system.schema(type ?? 'dataset');
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 6. listOrganizations
    server.tool(
        'listOrganizations',
        'List all government organization names that publish data on data.gov.il.',
        {},
        async () => {
            try {
                const organizations = await dataGovApi.organization.list();
                return textResult({ count: organizations.length, organizations });
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 7. getOrganizationDetails
    server.tool(
        'getOrganizationDetails',
        'Get detailed information about a specific organization including dataset count and metadata.',
        {
            id: z.string().describe('Organization ID or name'),
        },
        async ({ id }) => {
            try {
                const result = await dataGovApi.organization.show(id);
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 8. getOrganizationActivity
    server.tool(
        'getOrganizationActivity',
        'Get the activity stream (change history) of a specific organization.',
        {
            id: z.string().describe('Organization ID or name'),
            offset: z.number().int().min(0).optional().describe('Pagination offset'),
            limit: z.number().int().min(1).max(100).optional().describe('Maximum number of activities to return'),
        },
        async ({ id, offset, limit }) => {
            try {
                const result = await dataGovApi.organization.activity(id, { offset, limit });
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 9. listGroups
    server.tool(
        'listGroups',
        'List dataset categories (groups) on data.gov.il. Groups represent topic areas like health, transport, etc.',
        {
            orderBy: z.string().optional().describe('Field to order by (e.g., "name", "package_count")'),
            limit: z.number().int().min(1).max(100).optional().describe('Maximum number of results'),
            offset: z.number().int().min(0).optional().describe('Pagination offset'),
            allFields: z.boolean().optional().describe('Include full details for each group'),
        },
        async ({ orderBy, limit, offset, allFields }) => {
            try {
                const result = await dataGovApi.group.list({
                    order_by: orderBy,
                    limit,
                    offset,
                    all_fields: allFields,
                });
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 10. listTags
    server.tool(
        'listTags',
        'List all tags (keywords) used across datasets. Optionally filter by a search query.',
        {
            query: z.string().optional().describe('Search query for tags'),
            allFields: z.boolean().optional().describe('Include full metadata for each tag'),
        },
        async ({ query, allFields }) => {
            try {
                const result = await dataGovApi.tag.list({ query, all_fields: allFields });
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 11. listLicenses
    server.tool(
        'listLicenses',
        'Get the list of available data licenses on data.gov.il.',
        {},
        async () => {
            try {
                const result = await dataGovApi.system.licenses();
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 12. getStatus
    server.tool(
        'getStatus',
        'Get the CKAN system status including version and installed extensions.',
        {},
        async () => {
            try {
                const result = await dataGovApi.system.status();
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 13. searchResources
    server.tool(
        'searchResources',
        'Search for resource files (CSV, JSON, XLSX, etc.) on data.gov.il.',
        {
            query: z.string().describe('Search query for resources (e.g., "CSV files about schools", "education data")'),
            format: z.string().optional().describe('Filter by file format (e.g., "csv", "json", "xlsx")'),
            limit: z.number().int().min(1).max(100).optional().describe('Maximum number of resources to return (default 10)'),
        },
        async ({ query, format, limit }) => {
            try {
                const ckanQuery = format ? `format:${format}` : `name:${query}`;
                const result = await dataGovApi.resource.search({ query: ckanQuery, limit: limit ?? 10 });
                return textResult({ count: result.count, resources: result.results });
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 14. getResourceDetails
    server.tool(
        'getResourceDetails',
        'Get detailed metadata for a specific resource (file) by its ID.',
        {
            id: z.string().describe('Resource ID'),
            includeTracking: z.boolean().optional().describe('Include usage/tracking information'),
        },
        async ({ id, includeTracking }) => {
            try {
                const result = await dataGovApi.resource.show(id, includeTracking ?? false);
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 15. queryDatastoreResource
    server.tool(
        'queryDatastoreResource',
        'Query tabular data within a DataStore resource. Supports filtering by column values, full-text search, pagination, and sorting.',
        {
            resource_id: z.string().describe('The ID of the resource to query'),
            filters: z
                .record(z.string(), z.union([z.string(), z.number()]))
                .optional()
                .describe('Filter records by column values (e.g., {"city": "Jerusalem", "year": 2023})'),
            q: z.string().optional().describe('Full-text search query across all fields'),
            limit: z.number().int().min(1).max(100).optional().describe('Number of records to return (default 20)'),
            offset: z.number().int().min(0).optional().describe('Starting offset for pagination'),
            sort: z.string().optional().describe('Sort order (e.g., "population desc" or "name asc")'),
        },
        async ({ resource_id, filters, q, limit, offset, sort }) => {
            try {
                const result = await dataGovApi.datastore.search({
                    resource_id,
                    filters,
                    q,
                    limit: limit ?? 20,
                    offset: offset ?? 0,
                    sort,
                });
                return textResult(result);
            } catch (error) {
                return errorResult(error);
            }
        },
    );

    // 16. generateDataGovSourceUrl
    server.tool(
        'generateDataGovSourceUrl',
        'Generate a clickable data.gov.il portal URL for viewing a dataset or resource in the browser.',
        {
            orgName: z.string().describe('Organization slug/name (e.g., "labor", "airport_authority")'),
            datasetName: z.string().describe('Dataset slug/name'),
            resourceId: z.string().optional().describe('Resource UUID for direct resource link'),
            title: z.string().describe('Display title for the source link'),
        },
        async ({ orgName, datasetName, resourceId, title }) => {
            try {
                const url = resourceId
                    ? buildResourcePortalUrl(orgName, datasetName, resourceId)
                    : buildDatasetPortalUrl(orgName, datasetName);
                return textResult({ url, title });
            } catch (error) {
                return errorResult(error);
            }
        },
    );
}
