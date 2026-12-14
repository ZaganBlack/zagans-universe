/** Limit a number to the supplied inclusive bounds. */
export function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

/** Limit a normalized value to the range [0, 1]. */
export function clamp01(value: number): number {
    return clamp(value, 0, 1);
}
