import "server-only";

import {PublicError} from "@/lib/api/public-error";

import {detectApiGeneration, VersionSchema,} from "@headdeck/shared";

export type HeadscaleVersionInfo = {
    version: VersionSchema.Version;
    apiGeneration: VersionSchema.ApiGeneration;
};

const VERSION_CACHE_TTL = 60_000;

type VersionCache = {
    baseUrl: string;
    data: HeadscaleVersionInfo;
    expiresAt: number;
};

type PendingRequest = {
    baseUrl: string;
    promise: Promise<HeadscaleVersionInfo>;
};

let versionCache: VersionCache | undefined;
let pendingRequest: PendingRequest | undefined;

async function discoverHeadscaleVersion(
    baseUrl: string,
): Promise<HeadscaleVersionInfo> {
    const url = new URL("/version", baseUrl);

    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json",
        },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
        throw new PublicError(
            `Headscale version discovery failed (${response.status})`,
        );
    }

    const data: unknown = await response.json();

    const version = VersionSchema.VersionSchema.parse(data);

    const apiGeneration = detectApiGeneration(version.version);

    if (!apiGeneration) {
        throw new PublicError(
            "Unsupported Headscale version. HeadDeck supports v0.29 and v0.30.",
        );
    }

    return {
        version,
        apiGeneration,
    };
}

export async function getHeadscaleVersion(): Promise<HeadscaleVersionInfo> {
    const baseUrl = process.env.HEADSCALE_URL?.trim();

    if (!baseUrl) {
        throw new PublicError("HEADSCALE_URL is not configured");
    }

    if (
        versionCache?.baseUrl === baseUrl &&
        versionCache.expiresAt > Date.now()
    ) {
        return versionCache.data;
    }

    if (pendingRequest?.baseUrl === baseUrl) {
        return pendingRequest.promise;
    }

    const promise = discoverHeadscaleVersion(baseUrl)
        .then((data) => {
            if (pendingRequest?.promise === promise) {
                versionCache = {
                    baseUrl,
                    data,
                    expiresAt: Date.now() + VERSION_CACHE_TTL,
                };
            }

            return data;
        })
        .finally(() => {
            if (pendingRequest?.promise === promise) {
                pendingRequest = undefined;
            }
        });

    pendingRequest = {
        baseUrl,
        promise,
    };

    return promise;
}

export function invalidateHeadscaleVersionCache(): void {
    versionCache = undefined;
    pendingRequest = undefined;
}

export async function getHeadscaleApiGeneration(): Promise<VersionSchema.ApiGeneration> {
    const {apiGeneration} = await getHeadscaleVersion();

    return apiGeneration;
}