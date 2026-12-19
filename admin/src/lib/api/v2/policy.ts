import "server-only";

import {z} from "zod";

import {V2} from "@headdeck/shared";
import {getHeadscaleApiKey} from "@/lib/credential-helper";
import {headscaleTransport, headscaleTransportWithMetadata} from "@/lib/api/headscale-transport";

const PolicyETagSchema = z.string().regex(
    /^"[\x21\x23-\x7E]+"$/,
    "Invalid policy ETag.",
);

export type PolicySnapshot = {
    policy: V2.PolicySchema.Policy;
    etag: string;
};

async function getCredentials() {
    return {
        apiKey: await getHeadscaleApiKey(),
        apiGeneration: "native" as const,
    };
}

function getPolicyETag(headers: Headers): string {
    const result = PolicyETagSchema.safeParse(
        headers.get("ETag"),
    );

    if (!result.success) {
        throw new Error(
            "Headscale did not return a valid policy ETag.",
        );
    }

    return result.data;
}

export async function getPolicy(): Promise<PolicySnapshot> {
    const response =
        await headscaleTransportWithMetadata(
            await getCredentials(),
            "/policy",
            V2.PolicySchema.PolicySchema,
        );

    return {
        policy: response.data,
        etag: getPolicyETag(response.headers),
    };
}

export async function validatePolicy(
    input: V2.PolicySchema.SetPolicy,
): Promise<V2.PolicySchema.Policy> {
    const data =
        V2.PolicySchema.SetPolicySchema.parse(input);

    return headscaleTransport(
        await getCredentials(),
        "/policy?dryRun=true",
        V2.PolicySchema.PolicySchema,
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        },
    );
}

export async function setPolicy(
    input: V2.PolicySchema.SetPolicy,
    etag: string,
): Promise<PolicySnapshot> {
    const data =
        V2.PolicySchema.SetPolicySchema.parse(input);

    const expectedETag =
        PolicyETagSchema.parse(etag);

    const response =
        await headscaleTransportWithMetadata(
            await getCredentials(),
            "/policy",
            V2.PolicySchema.PolicySchema,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "If-Match": expectedETag,
                },
                body: JSON.stringify(data),
            },
        );

    return {
        policy: response.data,
        etag: getPolicyETag(response.headers),
    };
}

export async function reloadPolicy(): Promise<PolicySnapshot> {
    const response =
        await headscaleTransportWithMetadata(
            await getCredentials(),
            "/policy/reload",
            V2.PolicySchema.PolicySchema,
            {
                method: "POST",
            },
        );

    return {
        policy: response.data,
        etag: getPolicyETag(response.headers),
    };
}