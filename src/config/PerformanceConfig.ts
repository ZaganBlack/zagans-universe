export const PerformanceConfig = {
    enabled: import.meta.env.DEV,
    queryParameter: 'perf',
    refreshMilliseconds: 500,
} as const;
