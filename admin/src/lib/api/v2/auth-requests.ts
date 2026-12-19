import "server-only";

import {z} from "zod";

import {V2} from "@headdeck/shared";
import {getHeadscaleApiKey} from "@/lib/credential-helper";
import {headscaleTransport} from "@/lib/api/headscale-transport";

async function getCredentials() {
    return {
        apiKey: await getHeadscaleApiKey(),
        apiGeneration: "native" as const,
    };
}

function authRequestPath(id: string): string {
    const authId =
        V2.AuthRequestSchema.AuthRequestIdSchema.parse(id);

    return `/auth-requests/${encodeURIComponent(authId)}`;
}

export async function getAuthRequest(
    id: string,
): Promise<V2.AuthRequestSchema.AuthRequest> {
    return headscaleTransport(
        await getCredentials(),
        authRequestPath(id),
        V2.AuthRequestSchema.AuthRequestSchema,
    );
}

export async function registerAuthRequest(
    id: string,
    input: V2.AuthRequestSchema.RegisterAuthRequest,
): Promise<V2.NodeSchema.Node> {
    const data =
        V2.AuthRequestSchema.RegisterAuthRequestSchema
            .parse(input);

    return headscaleTransport(
        await getCredentials(),
        `${authRequestPath(id)}/register`,
        V2.NodeSchema.NodeSchema,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        },
    );
}

export async function approveAuthRequest(
    id: string,
): Promise<void> {
    await headscaleTransport(
        await getCredentials(),
        `${authRequestPath(id)}/approve`,
        z.undefined(),
        {
            method: "POST",
        },
    );
}

export async function rejectAuthRequest(
    id: string,
): Promise<void> {
    await headscaleTransport(
        await getCredentials(),
        `${authRequestPath(id)}/reject`,
        z.undefined(),
        {
            method: "POST",
        },
    );
}