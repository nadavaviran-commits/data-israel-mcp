/**
 * Data.gov.il CKAN API Client (standalone for MCP server)
 *
 * Mirrors the main project's client at src/lib/api/data-gov/client.ts
 * without any Next.js or Convex dependencies.
 */

import axios from 'axios';

const BASE_URL = 'https://data.gov.il/api/3';

interface DataGovResponse<T> {
    success: boolean;
    result: T;
    error?: { message: string; __type?: string };
}

const axiosInstance = axios.create({
    baseURL: BASE_URL,
    timeout: 10000,
    headers: { 'Content-Type': 'application/json' },
});

async function dataGovGet<T>(endpoint: string, params?: Record<string, unknown>): Promise<T> {
    const response = await axiosInstance.get<DataGovResponse<T>>(endpoint, { params });
    return response.data.result;
}

export const dataGovApi = {
    system: {
        status: async () => dataGovGet<Record<string, unknown>>('/action/status_show'),
        licenses: async () => dataGovGet<Array<Record<string, unknown>>>('/action/license_list'),
        schema: async (type: 'dataset' | 'info' = 'dataset') =>
            dataGovGet<Record<string, unknown>>('/action/scheming_dataset_schema_show', { type }),
    },

    dataset: {
        list: async () => dataGovGet<string[]>('/action/package_list'),
        search: async (params: { q?: string; sort?: string; rows?: number; start?: number }) =>
            dataGovGet<{ count: number; results: Array<Record<string, unknown>> }>(
                '/action/package_search',
                params,
            ),
        show: async (id: string) =>
            dataGovGet<Record<string, unknown>>('/action/package_show', { id }),
        activity: async (id: string, params?: { offset?: number; limit?: number }) =>
            dataGovGet<Array<Record<string, unknown>>>('/action/package_activity_list', {
                id,
                ...params,
            }),
    },

    organization: {
        list: async () => dataGovGet<string[]>('/action/organization_list'),
        show: async (id: string) =>
            dataGovGet<Record<string, unknown>>('/action/organization_show', { id }),
        activity: async (id: string, params?: { offset?: number; limit?: number }) =>
            dataGovGet<Array<Record<string, unknown>>>('/action/organization_activity_list', {
                id,
                ...params,
            }),
    },

    resource: {
        search: async (params: {
            query: string;
            order_by?: string;
            offset?: number;
            limit?: number;
        }) => dataGovGet<{ count: number; results: Array<Record<string, unknown>> }>('/action/resource_search', params),
        show: async (id: string, includeTracking = false) =>
            dataGovGet<Record<string, unknown>>('/action/resource_show', {
                id,
                include_tracking: includeTracking,
            }),
    },

    group: {
        list: async (params?: {
            order_by?: string;
            limit?: number;
            offset?: number;
            all_fields?: boolean;
        }) => dataGovGet<Array<Record<string, unknown>>>('/action/group_list', params),
    },

    tag: {
        list: async (params?: { query?: string; all_fields?: boolean }) =>
            dataGovGet<Array<Record<string, unknown>>>('/action/tag_list', params),
    },

    datastore: {
        search: async (params: {
            resource_id: string;
            filters?: Record<string, string | number>;
            q?: string;
            plain?: boolean;
            limit?: number;
            offset?: number;
            sort?: string;
        }) => {
            const queryParams: Record<string, unknown> = {
                resource_id: params.resource_id,
                limit: params.limit,
                offset: params.offset,
                sort: params.sort,
                q: params.q,
                plain: params.plain,
            };
            if (params.filters) {
                queryParams.filters = JSON.stringify(params.filters);
            }
            return dataGovGet<{
                fields: Array<{ id: string; type: string }>;
                records: Array<Record<string, unknown>>;
                total: number;
            }>('/action/datastore_search', queryParams);
        },
    },
};

// Portal URL builders
const DATAGOV_PORTAL_BASE = 'https://data.gov.il/he';

export function buildDatasetPortalUrl(orgName: string, datasetName: string): string {
    return `${DATAGOV_PORTAL_BASE}/datasets/${encodeURIComponent(orgName)}/${encodeURIComponent(datasetName)}`;
}

export function buildResourcePortalUrl(
    orgName: string,
    datasetName: string,
    resourceId: string,
): string {
    return `${buildDatasetPortalUrl(orgName, datasetName)}/${encodeURIComponent(resourceId)}`;
}
