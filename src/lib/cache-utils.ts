interface CacheEntry<T> {
    data: T;
    timestamp: number;
}

export class SimpleCache {
    private cache: Map<string, CacheEntry<unknown>>;
    private defaultTTL: number;

    constructor(defaultTTL: number = 300000) { // 5 minutes default
        this.cache = new Map();
        this.defaultTTL = defaultTTL;
    }

    set<T>(key: string, data: T, ttl?: number): void {
        this.cache.set(key, {
            data,
            timestamp: Date.now() + (ttl || this.defaultTTL),
        });
    }

    get<T>(key: string): T | null {
        const entry = this.cache.get(key) as CacheEntry<T> | undefined;

        if (!entry) return null;

        if (Date.now() > entry.timestamp) {
            this.cache.delete(key);
            return null;
        }

        return entry.data;
    }

    delete(key: string): void {
        this.cache.delete(key);
    }

    clear(): void {
        this.cache.clear();
    }

    // Clean expired entries
    cleanup(): void {
        const now = Date.now();
        for (const [key, entry] of this.cache.entries()) {
            if (now > entry.timestamp) {
                this.cache.delete(key);
            }
        }
    }
}

export const portfolioCache = new SimpleCache(300000); // 5 minutes

// Run cleanup every 10 minutes
if (typeof window === "undefined") {
    setInterval(() => portfolioCache.cleanup(), 600000);
}
