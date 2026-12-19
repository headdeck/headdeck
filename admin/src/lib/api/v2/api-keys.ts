import "server-only";

import {z} from "zod";
import {V2} from "@headdeck/shared";

import {getHeadscaleApiKey} from "@/lib/credential-helper";
import {headscaleTransport} from "@/lib/api/headscale-transport";
import {collectHeadscalePages} from "@/lib/api/pagination";

const ApiKeyIdSchema = z.string().regex(/^\d+$/);

function apiKeyPath(id: string): string {
    return `/api-keys/${
        encodeURIComponent(ApiKeyIdSchema.parse(id))
    }`;
}

async function getCredentials() {
    return {
        apiKey: await getHeadscaleApiKey(),
        apiGeneration: "native" as const,
    };
}

export async function listApiKeys(): Promise<{
    apiKeys: V2.ApiKeySchema.ApiKey[];
}> {
    const credentials = await getCredentials();

    const apiKeys = await collectHeadscalePages<
        V2.ApiKeySchema.ApiKey
    >(async (pageToken) => {
        const query = new URLSearchParams({
            pageSize: "1000",
        });

        if (pageToken) {
            query.set("pageToken", pageToken);
        }

        const response = await headscaleTransport(
            credentials,
            `/api-keys?${query.toString()}`,
            V2.ApiKeySchema.ListApiKeysResponseSchema,
            {
                method: "GET",
            },
        );

        return {
            items: response.apiKeys,
            nextPageToken: response.nextPageToken,
        };
    });

    return {apiKeys};
}

export async function getApiKey(
    id: string,
): Promise<V2.ApiKeySchema.ApiKey> {
    return headscaleTransport(
        await getCredentials(),
        apiKeyPath(id),
        V2.ApiKeySchema.ApiKeySchema,
        {
            method: "GET",
        },
    );
}

export async function createApiKey(
    input: V2.ApiKeySchema.CreateApiKey,
): Promise<V2.ApiKeySchema.CreatedApiKey> {
    const data = V2.ApiKeySchema.CreateApiKeySchema.parse(input);

    return headscaleTransport(
        await getCredentials(),
        "/api-keys",
        V2.ApiKeySchema.CreatedApiKeySchema,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        },
    );
}

export async function revokeApiKey(
    id: string,
): Promise<void> {
    await headscaleTransport(
        await getCredentials(),
        apiKeyPath(id),
        z.undefined(),
        {
            method: "DELETE",
        },
    );
}