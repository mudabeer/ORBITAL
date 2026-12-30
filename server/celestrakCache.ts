import { getCache, setCache } from "./redisCache.ts";
export type SatelliteGroupId = "stations" | "weather" | "science" | "starlink";

export type CacheStatus = "live" | "cached";

export interface GroupConfig {
  id: SatelliteGroupId;
  label: string;
  url: string;
  maxItems?: number;
}

export interface OmmJsonRecord {
  OBJECT_NAME: string;
  OBJECT_ID: string;
  EPOCH: string;
  MEAN_MOTION: number;
  ECCENTRICITY: number;
  INCLINATION: number;
  RA_OF_ASC_NODE: number;
  ARG_OF_PERICENTER: number;
  MEAN_ANOMALY: number;
  EPHEMERIS_TYPE?: number;
  CLASSIFICATION_TYPE?: string;
  NORAD_CAT_ID: number;
  ELEMENT_SET_NO?: number;
  REV_AT_EPOCH?: number;
  BSTAR?: number;
  MEAN_MOTION_DOT?: number;
  MEAN_MOTION_DDOT?: number;
}

export interface GroupSatellitesResponse {
  group: SatelliteGroupId;
  satellites: OmmJsonRecord[];
  fetchedAt: string;
  cacheStatus: CacheStatus;
  stale: boolean;
}

export interface AllSatellitesResponse {
  groups: GroupSatellitesResponse[];
  fetchedAt: string;
  cacheStatus: CacheStatus;
  stale: boolean;
}

interface CacheEntry {
  satellites: OmmJsonRecord[];
  fetchedAt: string;
  expiresAt: number;
}

export type FetchFn = (
  input: string | URL,
  init?: RequestInit,
) => Promise<Response>;

export type NowFn = () => number;

export interface SatelliteCacheStore {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
}

export interface CelesTrakCacheOptions {
  ttlMs?: number;
  fetchFn?: FetchFn;
  nowFn?: NowFn;
  cacheStore?: SatelliteCacheStore;
}

export class InvalidGroupError extends Error {
  readonly statusCode = 400;

  constructor(group: string) {
    super(
      `Invalid satellite group "${group}". Allowed groups: ${CURATED_GROUP_IDS.join(", ")}`,
    );
    this.name = "InvalidGroupError";
  }
} 

export class UpstreamFetchError extends Error {
  readonly statusCode = 502;

  constructor(message: string) {
    super(message);
    this.name = "UpstreamFetchError";
  }
}

export const DEFAULT_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
export const CACHE_RETENTION_SECONDS = 24 * 60 * 60; // 24 hours
export const STARLINK_MAX_ITEMS = 150;
export const CELESTRAK_FETCH_TIMEOUT_MS = 10_000;

const CELESTRAK_BASE_URL = "https://celestrak.org/NORAD/elements/gp.php";

function isValidOmmRecord(value: unknown): value is OmmJsonRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  const hasNoradId =
    (typeof record.NORAD_CAT_ID === "number" && Number.isFinite(record.NORAD_CAT_ID)) ||
    (typeof record.NORAD_CAT_ID === "string" && record.NORAD_CAT_ID.trim() !== "");
  const hasName =
    typeof record.OBJECT_NAME === "string" && record.OBJECT_NAME.trim() !== "";
  const hasEpoch =
    typeof record.EPOCH === "string" && record.EPOCH.trim() !== "";
  return hasNoradId && hasName && hasEpoch;
}

export const CURATED_GROUPS: Record<SatelliteGroupId, GroupConfig> = {
  stations: {
    id: "stations",
    label: "Space Stations",
    url: `${CELESTRAK_BASE_URL}?GROUP=stations&FORMAT=json`,
  },
  weather: {
    id: "weather",
    label: "Weather",
    url: `${CELESTRAK_BASE_URL}?GROUP=weather&FORMAT=json`,
  },
  science: {
    id: "science",
    label: "Science",
    url: `${CELESTRAK_BASE_URL}?GROUP=science&FORMAT=json`,
  },
  starlink: {
    id: "starlink",
    label: "Starlink",
    url: `${CELESTRAK_BASE_URL}?GROUP=starlink&FORMAT=json`,
    maxItems: STARLINK_MAX_ITEMS,
  },
};

export const CURATED_GROUP_IDS = Object.keys(
  CURATED_GROUPS,
) as SatelliteGroupId[];

export function isValidGroup(group: string): group is SatelliteGroupId {
  return Object.prototype.hasOwnProperty.call(CURATED_GROUPS, group);
}

export class CelesTrakCache {
  private readonly inFlight = new Map<
    SatelliteGroupId,
    Promise<GroupSatellitesResponse>
  >();
  private readonly memoryFallback = new Map<SatelliteGroupId, CacheEntry>();
  private readonly ttlMs: number;
  private readonly fetchFn: FetchFn;
  private readonly nowFn: NowFn;
  private readonly cacheStore: SatelliteCacheStore;

  constructor(options: CelesTrakCacheOptions = {}) {
    this.ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
    this.fetchFn = options.fetchFn ?? fetch;
    this.nowFn = options.nowFn ?? Date.now;
    this.cacheStore = options.cacheStore ?? { get: getCache, set: setCache };
  }

  async getGroup(group: string): Promise<GroupSatellitesResponse> {
    if (!isValidGroup(group)) {
      throw new InvalidGroupError(group);
    }

    // Request deduplication before hitting Redis
    const existingPromise = this.inFlight.get(group);
    if (existingPromise) {
      return existingPromise;
    }

    const cacheKey = `orbital:satellites:${group}`;
    let cached: CacheEntry | null;

    try {
      cached = await this.cacheStore.get<CacheEntry>(cacheKey);
      if (cached) {
        this.memoryFallback.set(group, cached);
      }
    } catch (error) {
      console.error("Redis read failed:", error);
      cached = this.memoryFallback.get(group) ?? null;
    }

    const now = this.nowFn();
    // Cache HIT
    if (cached && now < cached.expiresAt) {
      return {
        group,
        satellites: cached.satellites,
        fetchedAt: cached.fetchedAt,
        cacheStatus: "cached",
        stale: false,
      };
    }

    // Re-check inFlight after the async Redis read
    const concurrentPromise = this.inFlight.get(group);
    if (concurrentPromise) {
      return concurrentPromise;
    }

    // Cache MISS or EXPIRED
    const fetchPromise = this.refreshGroup(group, cached).finally(() => {
      this.inFlight.delete(group);
    });

    this.inFlight.set(group, fetchPromise);

    return fetchPromise;
  }

  async getAllGroups(): Promise<AllSatellitesResponse> {
    const results = await Promise.allSettled(
      CURATED_GROUP_IDS.map((groupId) => this.getGroup(groupId)),
    );

    const groups: GroupSatellitesResponse[] = [];
    const errors: string[] = [];

    for (const result of results) {
      if (result.status === "fulfilled") {
        groups.push(result.value);
      } else {
        errors.push(
          result.reason instanceof Error
            ? result.reason.message
            : String(result.reason),
        );
      }
    }

    if (groups.length === 0) {
      throw new UpstreamFetchError(
        `Failed to fetch all curated satellite groups: ${errors.join("; ")}`,
      );
    }

    const cacheStatus: CacheStatus = groups.some(
      (g) => g.cacheStatus === "live",
    )
      ? "live"
      : "cached";
    const stale = groups.some((g) => g.stale) || errors.length > 0;
    const fetchedAt = groups.reduce(
      (latest, g) => (g.fetchedAt > latest ? g.fetchedAt : latest),
      groups[0].fetchedAt,
    );

    return {
      groups,
      fetchedAt,
      cacheStatus,
      stale,
    };
  }

  private async refreshGroup(
    group: SatelliteGroupId,
    staleEntry: CacheEntry | null,
  ): Promise<GroupSatellitesResponse> {
    const config = CURATED_GROUPS[group];

    try {
      const response = await this.fetchFn(config.url, {
        headers: {
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(CELESTRAK_FETCH_TIMEOUT_MS),
      });

      if (!response.ok) {
        throw new UpstreamFetchError(
          `CelesTrak returned HTTP ${response.status} for group "${group}"`,
        );
      }

      const payload: unknown = await response.json();
      if (!Array.isArray(payload) || payload.length === 0) {
        throw new UpstreamFetchError(
          `CelesTrak returned empty or non-array JSON for group "${group}"`,
        );
      }

      const validRecords = payload.filter(isValidOmmRecord);
      if (validRecords.length === 0) {
        throw new UpstreamFetchError(
          `CelesTrak returned malformed records for group "${group}"`,
        );
      }

      const satellites =
        config.maxItems !== undefined
          ? validRecords.slice(0, config.maxItems)
          : validRecords;

      const now = this.nowFn();
      const fetchedAt = new Date(now).toISOString();

      const cacheEntry: CacheEntry = {
        satellites,
        fetchedAt,
        expiresAt: now + this.ttlMs,
      };

      this.memoryFallback.set(group, cacheEntry);

      try {
        await this.cacheStore.set(
          `orbital:satellites:${group}`,
          cacheEntry,
          CACHE_RETENTION_SECONDS,
        );
      } catch (error) {
        console.error("Redis write failed:", error);
      }

      return {
        group,
        satellites,
        fetchedAt,
        cacheStatus: "live",
        stale: false,
      };
    } catch (error) {
      if (staleEntry) {
        return {
          group,
          satellites: staleEntry.satellites,
          fetchedAt: staleEntry.fetchedAt,
          cacheStatus: "cached",
          stale: true,
        };
      }

      if (error instanceof UpstreamFetchError) {
        throw error;
      }
      console.error(`Failed to fetch CelesTrak group "${group}":`, error);
      throw new UpstreamFetchError(
        `Failed to fetch CelesTrak group "${group}": ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
