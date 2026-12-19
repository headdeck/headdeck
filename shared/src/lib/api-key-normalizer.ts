import type {ApiKey as LegacyApiKey} from "../schemas/api-key.schema.js";
import type {ApiKey as NativeApiKey} from "../schemas/v2/api-key.schema.js";
import type {ManagedApiKey} from "@/models/api-key.model";

function normalizeTimestamp(
    value: string | null,
): string | null {
    if (
        !value ||
        value.startsWith("0001-01-01T00:00:00")
    ) {
        return null;
    }

    return value;
}

function getLegacyApiKeyState(
    expiry: string | null,
    now: number,
): string {
    if (expiry === null) {
        return "valid";
    }

    const expiryTime = Date.parse(expiry);

    if (!Number.isFinite(expiryTime)) {
        return "unknown";
    }

    return expiryTime <= now
        ? "expired"
        : "valid";
}

export function normalizeLegacyApiKey(
    apiKey: LegacyApiKey,
    now: number = Date.now(),
): ManagedApiKey {
    const expiry = normalizeTimestamp(
        apiKey.expiration,
    );

    return {
        apiGeneration: "legacy",

        id: apiKey.id,
        prefix: apiKey.prefix,

        owner: null,

        state: getLegacyApiKeyState(expiry, now),

        expiry,
        created: normalizeTimestamp(apiKey.createdAt),
        lastSeen: normalizeTimestamp(apiKey.lastSeen),

        revoked: null,
        removal: null,
    };
}

export function normalizeNativeApiKey(
    apiKey: NativeApiKey,
): ManagedApiKey {
    return {
        apiGeneration: "native",

        id: apiKey.id,
        prefix: apiKey.prefix,

        owner: apiKey.owner?.user ?? null,

        state: apiKey.state,

        expiry: apiKey.expiry,
        created: apiKey.created,
        lastSeen: apiKey.lastSeen,

        revoked: apiKey.revoked,
        removal: apiKey.removal,
    };
}