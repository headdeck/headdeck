import "server-only";

import {PublicError} from "@/lib/api/public-error";

import {z} from "zod";

import {AuthKeyModel, normalizeLegacyAuthKey, normalizeNativeAuthKey, PreAuthKeySchema, V2} from "@headdeck/shared";
import {headscaleRequest} from "@/lib/api/headscale-client";
import {getHeadscaleApiGeneration} from "@/lib/api/headscale-version";

import * as NativeAuthKeys from "@/lib/api/v2/auth-keys";

export const CreateManagedAuthKeySchema = z.discriminatedUnion(
    "apiGeneration",
    [
        z.object({
            apiGeneration: z.literal("legacy"),
            input: PreAuthKeySchema.CreatePreAuthKeySchema,
        }),
        z.object({
            apiGeneration: z.literal("native"),
            input: V2.AuthKeySchema.CreateAuthKeySchema,
        }),
    ],
);

export type CreateManagedAuthKey = z.infer<
    typeof CreateManagedAuthKeySchema
>;

export type CreatedManagedAuthKey = {
    authKey: AuthKeyModel.ManagedAuthKey;
    key: string;
};

export const AuthKeyMutationTargetSchema = z.strictObject({
    apiGeneration: z.enum(["legacy", "native"]),
    id: z.string().regex(/^\d+$/),
});

export type AuthKeyMutationTarget = z.infer<
    typeof AuthKeyMutationTargetSchema
>;

// Legacy API

export async function listPreAuthKeys(): Promise<
    PreAuthKeySchema.ListPreAuthKeysResponse
> {
    return headscaleRequest(
        "/preauthkey",
        PreAuthKeySchema.ListPreAuthKeysResponseSchema,
    );
}

export async function createPreAuthKey(
    input: PreAuthKeySchema.CreatePreAuthKey,
): Promise<PreAuthKeySchema.CreatePreAuthKeyResponse> {
    const data = PreAuthKeySchema.CreatePreAuthKeySchema.parse(input);

    return headscaleRequest(
        "/preauthkey",
        PreAuthKeySchema.CreatePreAuthKeyResponseSchema,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        },
    );
}

export async function expirePreAuthKey(
    input: PreAuthKeySchema.ExpirePreAuthKey,
): Promise<PreAuthKeySchema.ExpirePreAuthKeyResponse> {
    const {id} = PreAuthKeySchema.ExpirePreAuthKeySchema.parse(input);

    return headscaleRequest(
        "/preauthkey/expire",
        PreAuthKeySchema.ExpirePreAuthKeyResponseSchema,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({id}),
        },
    );
}

export async function deletePreAuthKey(
    input: PreAuthKeySchema.DeletePreAuthKey,
): Promise<PreAuthKeySchema.DeletePreAuthKeyResponse> {
    const {id} = PreAuthKeySchema.DeletePreAuthKeySchema.parse(input);

    const params = new URLSearchParams({id});

    return headscaleRequest(
        `/preauthkey?${params.toString()}`,
        PreAuthKeySchema.DeletePreAuthKeyResponseSchema,
        {
            method: "DELETE",
        },
    );
}

// Version-aware API

async function assertApiGeneration(
    expected: "legacy" | "native",
): Promise<void> {
    const generation = await getHeadscaleApiGeneration();

    if (generation !== expected) {
        throw new PublicError(
            "The Headscale API version has changed. " +
            "Refresh the page before making changes.",
        );
    }
}

function validateExpiry(expiry: string): void {
    const expiryTime = Date.parse(expiry);

    if (
        !Number.isFinite(expiryTime) ||
        expiryTime <= Date.now()
    ) {
        throw new PublicError(
            "Authentication key expiration must be in the future.",
        );
    }
}

export async function listManagedAuthKeys(): Promise<
    AuthKeyModel.ManagedAuthKeyList
> {
    const generation = await getHeadscaleApiGeneration();

    if (generation === "native") {
        const {authKeys} = await NativeAuthKeys.listAuthKeys();

        return {
            authKeys: authKeys.map(normalizeNativeAuthKey),
        };
    }

    const {preAuthKeys} = await listPreAuthKeys();
    const now = Date.now();

    return {
        authKeys: preAuthKeys.map(
            (authKey) => normalizeLegacyAuthKey(authKey, now),
        ),
    };
}

export async function createManagedAuthKey(
    input: CreateManagedAuthKey,
): Promise<CreatedManagedAuthKey> {
    const data = CreateManagedAuthKeySchema.parse(input);

    await assertApiGeneration(data.apiGeneration);

    if (data.apiGeneration === "native") {
        validateExpiry(data.input.expiry);

        const result = await NativeAuthKeys.createAuthKey(
            data.input,
        );

        return {
            authKey: normalizeNativeAuthKey(result),
            key: result.key,
        };
    }

    validateExpiry(data.input.expiration);

    const {preAuthKey} = await createPreAuthKey(
        data.input,
    );

    return {
        authKey: normalizeLegacyAuthKey(preAuthKey),
        key: preAuthKey.key,
    };
}

export async function expireManagedAuthKey(
    input: AuthKeyMutationTarget,
): Promise<void> {
    const target = AuthKeyMutationTargetSchema.parse(input);

    await assertApiGeneration(target.apiGeneration);

    if (target.apiGeneration !== "legacy") {
        throw new PublicError(
            "Native authentication keys cannot be expired manually. " +
            "Use revocation instead.",
        );
    }

    await expirePreAuthKey({
        id: target.id,
    });
}

export async function deleteManagedAuthKey(
    input: AuthKeyMutationTarget,
): Promise<void> {
    const target = AuthKeyMutationTargetSchema.parse(input);

    await assertApiGeneration(target.apiGeneration);

    if (target.apiGeneration !== "legacy") {
        throw new PublicError(
            "Native authentication keys cannot be deleted directly. " +
            "Use revocation instead.",
        );
    }

    await deletePreAuthKey({
        id: target.id,
    });
}

export async function revokeManagedAuthKey(
    input: AuthKeyMutationTarget,
): Promise<void> {
    const target = AuthKeyMutationTargetSchema.parse(input);

    await assertApiGeneration(target.apiGeneration);

    if (target.apiGeneration !== "native") {
        throw new PublicError(
            "Authentication key revocation requires " +
            "the native Headscale API.",
        );
    }

    await NativeAuthKeys.revokeAuthKey(target.id);
}