import "server-only";

import {PublicError} from "@/lib/api/public-error";

import {ApiKeyModel, ApiKeySchema, normalizeLegacyApiKey, normalizeNativeApiKey} from "@headdeck/shared";

import {headscaleRequest} from "@/lib/api/headscale-client";
import {getHeadscaleApiGeneration} from "@/lib/api/headscale-version";

import * as NativeApiKeys from "@/lib/api/v2/api-keys";

export async function listApiKeys() {
    const response = await headscaleRequest(
        "/apikey",
        ApiKeySchema.ListApiKeysResponseSchema,
    );

    return response.apiKeys;
}

export async function listManagedApiKeys(): Promise<
    ApiKeyModel.ManagedApiKey[]
> {
    const generation = await getHeadscaleApiGeneration();

    if (generation === "native") {
        const {apiKeys} = await NativeApiKeys.listApiKeys();

        return apiKeys.map(normalizeNativeApiKey);
    }

    const apiKeys = await listApiKeys();
    const now = Date.now();

    return apiKeys.map(
        (apiKey) => normalizeLegacyApiKey(apiKey, now),
    );
}

export async function createApiKey(
    input: ApiKeySchema.CreateApiKey,
) {
    const data = ApiKeySchema.CreateApiKeySchema.parse(input);

    return headscaleRequest(
        "/apikey",
        ApiKeySchema.CreateApiKeyResponseSchema,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        },
    );
}

export async function createManagedApiKey(
    input: ApiKeySchema.CreateApiKey,
): Promise<{ apiKey: string }> {
    const data = ApiKeySchema.CreateApiKeySchema.parse(input);
    const generation = await getHeadscaleApiGeneration();

    if (generation === "native") {
        const expiry = data.expiration ??
            new Date(
                Date.now() + 90 * 24 * 60 * 60 * 1000,
            ).toISOString();

        const expiryTime = Date.parse(expiry);

        if (
            !Number.isFinite(expiryTime) ||
            expiryTime <= Date.now()
        ) {
            throw new PublicError(
                "API key expiration must be in the future.",
            );
        }

        const result = await NativeApiKeys.createApiKey({
            expiry,
        });

        return {
            apiKey: result.key,
        };
    }

    return createApiKey(data);
}

export async function expireApiKey(
    input: ApiKeySchema.ExpireApiKey,
) {
    const data = ApiKeySchema.ExpireApiKeySchema.parse(input);

    return headscaleRequest(
        "/apikey/expire",
        ApiKeySchema.ExpireApiKeyResponseSchema,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                prefix: data.prefix,
            }),
        },
    );
}

export async function deleteApiKey(
    input: ApiKeySchema.DeleteApiKey,
) {
    const data = ApiKeySchema.DeleteApiKeySchema.parse(input);

    return headscaleRequest(
        `/apikey/${encodeURIComponent(data.prefix)}`,
        ApiKeySchema.DeleteApiKeyResponseSchema,
        {
            method: "DELETE",
        },
    );
}