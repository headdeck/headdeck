import type {PreAuthKey as LegacyAuthKey,} from "../schemas/pre-auth-key.schema.js";
import type {AuthKey as NativeAuthKey,} from "../schemas/v2/auth-key.schema.js";
import type {ManagedAuthKey,} from "@/models/auth-key.model";

function normalizeTimestamp(
    value: string | null | undefined,
): string | null {
    if (
        !value ||
        value.startsWith("0001-01-01T00:00:00")
    ) {
        return null;
    }

    return value;
}

function getLegacyAuthKeyState(
    authKey: LegacyAuthKey,
    expiry: string | null,
    now: number,
): string {
    if (authKey.used && !authKey.reusable) {
        return "used";
    }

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

export function normalizeLegacyAuthKey(
    authKey: LegacyAuthKey,
    now: number = Date.now(),
): ManagedAuthKey {
    const expiry = normalizeTimestamp(
        authKey.expiration,
    );

    const user = authKey.user;

    return {
        apiGeneration: "legacy",

        id: authKey.id,
        prefix: null,
        description: null,

        user: user
            ? {
                id: user.id,
                name: user.name,
                loginName:
                    user.email ||
                    user.name ||
                    user.providerId,
                displayName: user.displayName,
                email: user.email,
            }
            : null,

        tags: authKey.aclTags,

        createdBy: null,

        state: getLegacyAuthKeyState(
            authKey,
            expiry,
            now,
        ),

        used: authKey.used,
        firstUsed: null,

        reusable: authKey.reusable,
        preapproved: null,
        ephemeral: authKey.ephemeral,

        expiry,
        created: normalizeTimestamp(
            authKey.createdAt,
        ),

        revoked: null,
        removal: null,
    };
}

export function normalizeNativeAuthKey(
    authKey: NativeAuthKey,
): ManagedAuthKey {
    return {
        apiGeneration: "native",

        id: authKey.id,
        prefix: authKey.prefix,
        description: authKey.description,

        user: authKey.owner.user,
        tags: authKey.owner.tags,

        createdBy: authKey.createdBy,

        state: authKey.state,

        used: authKey.used,
        firstUsed: authKey.firstUsed,

        reusable: authKey.reusable,
        preapproved: authKey.preapproved,
        ephemeral: authKey.ephemeral,

        expiry: authKey.expiry,
        created: authKey.created,
        revoked: authKey.revoked,
        removal: authKey.removal,
    };
}