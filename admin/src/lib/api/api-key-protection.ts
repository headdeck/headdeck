import "server-only";

import type {ApiKeyModel} from "@headdeck/shared";
import {getHeadscaleApiKey} from "@/lib/credential-helper";
import {listApiKeys, listManagedApiKeys} from "@/lib/api/api-keys";

export async function getCurrentApiKey(): Promise<string> {
    const apiKey = await getHeadscaleApiKey();

    if (!apiKey.startsWith("hskey-api-")) {
        throw new Error(
            "Invalid Headscale API key format",
        );
    }

    return apiKey;
}

export function isCurrentApiKey(
    listedPrefix: string,
    currentApiKey: string,
): boolean {
    if (
        !listedPrefix.startsWith("hskey-api-") ||
        !listedPrefix.endsWith("-***")
    ) {
        return false;
    }

    const visiblePrefix = listedPrefix.slice(0, -3);

    return currentApiKey.startsWith(visiblePrefix);
}

export function isCurrentManagedApiKey(
    apiKey: ApiKeyModel.ManagedApiKey,
    currentApiKey: string,
): boolean {
    if (apiKey.apiGeneration === "legacy") {
        return isCurrentApiKey(
            apiKey.prefix,
            currentApiKey,
        );
    }

    if (!/^[A-Za-z0-9_-]+$/.test(apiKey.prefix)) {
        return false;
    }

    return currentApiKey.startsWith(
        `hskey-api-${apiKey.prefix}-`,
    );
}

export function resolveCurrentManagedApiKey(
    apiKeys: ApiKeyModel.ManagedApiKey[],
    currentApiKey: string,
): ApiKeyModel.ManagedApiKey | null {
    const matches = apiKeys.filter(
        (apiKey) => isCurrentManagedApiKey(
            apiKey,
            currentApiKey,
        ),
    );

    return matches.length === 1
        ? matches[0]
        : null;
}

export async function assertNotCurrentApiKey(
    targetPrefix: string,
): Promise<void> {
    const [currentApiKey, apiKeys] = await Promise.all([
        getCurrentApiKey(),
        listApiKeys(),
    ]);

    const currentMatches = apiKeys.filter(
        (key) => isCurrentApiKey(
            key.prefix,
            currentApiKey,
        ),
    );

    if (currentMatches.length !== 1) {
        throw new Error(
            "Unable to identify the current API key. " +
            "Credential modification has been blocked.",
        );
    }

    const targetMatches = apiKeys.filter(
        (key) => key.prefix === targetPrefix,
    );

    if (targetMatches.length !== 1) {
        throw new Error(
            "Unable to uniquely identify the target API key.",
        );
    }

    if (targetMatches[0].id === currentMatches[0].id) {
        throw new Error(
            "You cannot expire or delete the API key " +
            "used by your current session.",
        );
    }
}

export async function assertNotCurrentManagedApiKey(
    targetId: string,
): Promise<ApiKeyModel.ManagedApiKey> {
    const [currentApiKey, apiKeys] = await Promise.all([
        getCurrentApiKey(),
        listManagedApiKeys(),
    ]);

    const current = resolveCurrentManagedApiKey(
        apiKeys,
        currentApiKey,
    );

    if (!current) {
        throw new Error(
            "Unable to identify the current API key. " +
            "Credential modification has been blocked.",
        );
    }

    const targetMatches = apiKeys.filter(
        (apiKey) => apiKey.id === targetId,
    );

    if (targetMatches.length !== 1) {
        throw new Error(
            "Unable to uniquely identify the target API key.",
        );
    }

    const target = targetMatches[0];

    if (target.id === current.id) {
        throw new Error(
            "You cannot expire, delete or revoke the API key " +
            "used by your current session.",
        );
    }

    return target;
}