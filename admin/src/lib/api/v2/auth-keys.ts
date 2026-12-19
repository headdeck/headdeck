import "server-only";

import {z} from "zod";
import {V2} from "@headdeck/shared";

import {getHeadscaleApiKey} from "@/lib/credential-helper";
import {headscaleTransport} from "@/lib/api/headscale-transport";
import {collectHeadscalePages} from "@/lib/api/pagination";

const AuthKeyIdSchema = z.string().regex(/^\d+$/);

function authKeyPath(id: string): string {
    return `/auth-keys/${
        encodeURIComponent(AuthKeyIdSchema.parse(id))
    }`;
}

async function getCredentials() {
    return {
        apiKey: await getHeadscaleApiKey(),
        apiGeneration: "native" as const,
    };
}

export async function listAuthKeys(): Promise<{
    authKeys: V2.AuthKeySchema.AuthKey[];
}> {
    const credentials = await getCredentials();

    const authKeys = await collectHeadscalePages<
        V2.AuthKeySchema.AuthKey
    >(async (pageToken) => {
        const query = new URLSearchParams({
            pageSize: "1000",
        });

        if (pageToken) {
            query.set("pageToken", pageToken);
        }

        const response = await headscaleTransport(
            credentials,
            `/auth-keys?${query.toString()}`,
            V2.AuthKeySchema.ListAuthKeysResponseSchema,
            {
                method: "GET",
            },
        );

        return {
            items: response.authKeys,
            nextPageToken: response.nextPageToken,
        };
    });

    return {authKeys};
}

export async function getAuthKey(
    id: string,
): Promise<V2.AuthKeySchema.AuthKey> {
    return headscaleTransport(
        await getCredentials(),
        authKeyPath(id),
        V2.AuthKeySchema.AuthKeySchema,
        {
            method: "GET",
        },
    );
}

export async function createAuthKey(
    input: V2.AuthKeySchema.CreateAuthKey,
): Promise<V2.AuthKeySchema.CreatedAuthKey> {
    const data = V2.AuthKeySchema.CreateAuthKeySchema.parse(input);

    const expiryTime = Date.parse(data.expiry);

    if (
        !Number.isFinite(expiryTime) ||
        expiryTime <= Date.now()
    ) {
        throw new Error(
            "Authentication key expiration must be in the future.",
        );
    }

    return headscaleTransport(
        await getCredentials(),
        "/auth-keys",
        V2.AuthKeySchema.CreatedAuthKeySchema,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        },
    );
}

export async function revokeAuthKey(
    id: string,
): Promise<void> {
    await headscaleTransport(
        await getCredentials(),
        authKeyPath(id),
        z.undefined(),
        {
            method: "DELETE",
        },
    );
}