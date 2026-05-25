/**
 * CBS (Central Bureau of Statistics) API Client (standalone for MCP server)
 *
 * Mirrors the main project's client at src/lib/api/cbs/client.ts
 * without any Next.js dependencies.
 */

import axios, { type AxiosInstance } from 'axios';
import pLimit from 'p-limit';
import { parseStringPromise } from 'xml2js';
import { sleep } from '../utils.js';

// Base URLs
const CBS_SERIES_BASE_URL = 'https://apis.cbs.gov.il/series';
const CBS_PRICE_INDEX_BASE_URL = 'https://api.cbs.gov.il/index';
const CBS_DICTIONARY_BASE_URL = 'https://api.cbs.gov.il/dictionary';

// Axios instances
const commonConfig = {
    timeout: 15000,
    headers: { Accept: 'application/json' },
};

const seriesCatalogInstance = axios.create({
    ...commonConfig,
    baseURL: CBS_SERIES_BASE_URL,
});

const seriesDataInstance = axios.create({
    ...commonConfig,
    baseURL: CBS_SERIES_BASE_URL,
    params: { format: 'json', download: 'false' },
});

const priceIndexInstance = axios.create({
    ...commonConfig,
    baseURL: CBS_PRICE_INDEX_BASE_URL,
    params: { format: 'json', download: 'false' },
});

const dictionaryInstance = axios.create({
    ...commonConfig,
    baseURL: CBS_DICTIONARY_BASE_URL,
    params: { format: 'json', download: 'false' },
});

// Concurrency limiter
const cbsLimit = pLimit(5);

// Retry logic
const RETRYABLE_STATUS_CODES = new Set([500, 502, 503, 504]);
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

function isXmlContent(text: string): boolean {
    const trimmed = text.trimStart();
    return trimmed.startsWith('<?xml') || (trimmed.startsWith('<') && !trimmed.startsWith('<html'));
}

async function parseXml<T>(xml: string): Promise<T> {
    return parseStringPromise(xml, {
        explicitArray: true,
        ignoreAttrs: false,
        mergeAttrs: true,
    }) as Promise<T>;
}

function cbsGet<T>(
    instance: AxiosInstance,
    endpoint: string,
    params?: Record<string, unknown>,
): Promise<T> {
    return cbsLimit(() => cbsGetWithRetry<T>(instance, endpoint, params));
}

async function cbsGetWithRetry<T>(
    instance: AxiosInstance,
    endpoint: string,
    params?: Record<string, unknown>,
): Promise<T> {
    let lastError: Error | undefined;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            const response = await instance.get<T>(endpoint, { params });
            const data = response.data;

            if (typeof data === 'string') {
                if (data.includes('<html')) {
                    throw new Error(
                        'CBS API returned an error page instead of data. The requested path may be invalid.',
                    );
                }
                if (isXmlContent(data)) {
                    return await parseXml<T>(data);
                }
            }

            return data;
        } catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));

            const status = axios.isAxiosError(error) ? error.response?.status : undefined;
            const isRetryable = status !== undefined && RETRYABLE_STATUS_CODES.has(status);
            const isTimeout = axios.isAxiosError(error) && error.code === 'ECONNABORTED';

            if ((isRetryable || isTimeout) && attempt < MAX_RETRIES) {
                await sleep(BASE_DELAY_MS * Math.pow(2, attempt));
                continue;
            }

            throw lastError;
        }
    }

    throw lastError ?? new Error('CBS API request failed after retries');
}

// Type definitions
type CbsLang = 'he' | 'en';

// CBS API client
export const cbsApi = {
    series: {
        catalog: async (params: {
            id: number;
            subject?: string;
            lang?: CbsLang;
            page?: number;
            pagesize?: number;
        }) => {
            return cbsGet<Record<string, unknown>>(seriesCatalogInstance, '/catalog/level', {
                id: params.id,
                subject: params.subject,
                lang: params.lang,
                page: params.page,
                pagesize: params.pagesize,
            });
        },

        catalogByPath: async (params: {
            id: string;
            lang?: CbsLang;
            page?: number;
            pagesize?: number;
        }) => {
            return cbsGet<Record<string, unknown>>(seriesCatalogInstance, '/catalog/path', {
                id: params.id,
                lang: params.lang,
                page: params.page,
                pagesize: params.pagesize,
            });
        },

        data: async (params: {
            id: string;
            startPeriod?: string;
            endPeriod?: string;
            last?: number;
            addNull?: boolean;
            data_hide?: boolean;
            lang?: CbsLang;
            page?: number;
            pagesize?: number;
        }) => {
            return cbsGet<Record<string, unknown>>(seriesDataInstance, '/data/list', {
                id: params.id,
                startPeriod: params.startPeriod,
                endPeriod: params.endPeriod,
                last: params.last,
                addNull: params.addNull,
                data_hide: params.data_hide,
                lang: params.lang,
                page: params.page,
                pagesize: params.pagesize,
            });
        },

        dataByPath: async (params: {
            id: string;
            startPeriod?: string;
            endPeriod?: string;
            last?: number;
            lang?: CbsLang;
            page?: number;
            pagesize?: number;
        }) => {
            return cbsGet<Record<string, unknown>>(seriesDataInstance, '/data/path', {
                id: params.id,
                startPeriod: params.startPeriod,
                endPeriod: params.endPeriod,
                last: params.last,
                lang: params.lang,
                page: params.page,
                pagesize: params.pagesize,
            });
        },
    },

    priceIndex: {
        catalog: async (params?: { lang?: CbsLang; page?: number; pagesize?: number }) => {
            return cbsGet<Record<string, unknown>>(priceIndexInstance, '/catalog/catalog', {
                lang: params?.lang,
                page: params?.page,
                pagesize: params?.pagesize,
            });
        },

        chapter: async (
            id: string,
            params?: { lang?: CbsLang; page?: number; pagesize?: number },
        ) => {
            return cbsGet<Record<string, unknown>>(priceIndexInstance, '/catalog/chapter', {
                id,
                lang: params?.lang,
                page: params?.page,
                pagesize: params?.pagesize,
            });
        },

        subject: async (
            id: string,
            params?: { lang?: CbsLang; page?: number; pagesize?: number },
        ) => {
            return cbsGet<Record<string, unknown>>(priceIndexInstance, '/catalog/subject', {
                id,
                lang: params?.lang,
                page: params?.page,
                pagesize: params?.pagesize,
            });
        },

        price: async (params: {
            id: string;
            startPeriod?: string;
            endPeriod?: string;
            last?: number;
            coef?: boolean;
            lang?: CbsLang;
        }) => {
            return cbsGet<Record<string, unknown>>(priceIndexInstance, '/data/price', {
                id: params.id,
                startPeriod: params.startPeriod,
                endPeriod: params.endPeriod,
                last: params.last,
                coef: params.coef,
                lang: params.lang,
            });
        },

        calculator: async (params: {
            id: string;
            startDate: string;
            endDate: string;
            sum?: number;
            lang?: CbsLang;
        }) => {
            return cbsGet<Record<string, unknown>>(
                priceIndexInstance,
                `/data/calculator/${encodeURIComponent(params.id)}`,
                {
                    startDate: params.startDate,
                    endDate: params.endDate,
                    sum: params.sum,
                    lang: params.lang,
                },
            );
        },
    },

    dictionary: {
        search: async (
            subject: string,
            resource: string,
            params?: Record<string, unknown>,
        ) => {
            return cbsGet<Record<string, unknown>>(
                dictionaryInstance,
                `/${subject}/${resource}`,
                params,
            );
        },
    },
};

// URL builders for source URLs
export function buildSeriesDataUrl(params: {
    id?: string;
    lang?: string;
}): string {
    const url = new URL(`${CBS_SERIES_BASE_URL}/data/list`);
    url.searchParams.set('format', 'json');
    if (params.id) url.searchParams.set('id', params.id);
    if (params.lang) url.searchParams.set('lang', params.lang);
    return url.toString();
}

export function buildPriceIndexUrl(params: {
    id?: string;
    lang?: string;
}): string {
    const url = new URL(`${CBS_PRICE_INDEX_BASE_URL}/data/price`);
    url.searchParams.set('format', 'json');
    if (params.id) url.searchParams.set('id', params.id);
    if (params.lang) url.searchParams.set('lang', params.lang);
    return url.toString();
}

export function buildDictionaryUrl(params: {
    q?: string;
    lang?: string;
}): string {
    const url = new URL(`${CBS_DICTIONARY_BASE_URL}/geo/localities`);
    url.searchParams.set('format', 'json');
    if (params.q) url.searchParams.set('q', params.q);
    if (params.lang) url.searchParams.set('lang', params.lang);
    return url.toString();
}
