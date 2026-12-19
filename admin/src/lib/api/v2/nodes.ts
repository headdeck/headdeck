import "server-only";

import {z} from "zod";
import {V2} from "@headdeck/shared";

import {getHeadscaleApiKey} from "@/lib/credential-helper";
import {headscaleTransport} from "@/lib/api/headscale-transport";
import {collectHeadscalePages} from "@/lib/api/pagination";

const NodeIdSchema = z.string().regex(/^[0-9]+$/);
const NodeRevisionSchema = z.string().regex(/^[\x21\x23-\x7E]+$/);

function nodePath(id: string): string {
    return `/nodes/${encodeURIComponent(NodeIdSchema.parse(id))}`;
}

function mutationHeaders(revision: string): Headers {
    const validatedRevision = NodeRevisionSchema.parse(revision);

    return new Headers({
        "Content-Type": "application/json",
        "If-Match": `"${validatedRevision}"`,
    });
}

async function getCredentials() {
    return {
        apiKey: await getHeadscaleApiKey(),
        apiGeneration: "native" as const,
    };
}

export async function listNodes(): Promise<V2.NodeSchema.ListNodesResponse> {
    const credentials = await getCredentials();

    const nodes = await collectHeadscalePages(
        async (pageToken) => {
            const params = new URLSearchParams({
                pageSize: "1000",
            });

            if (pageToken) {
                params.set("pageToken", pageToken);
            }

            const page = await headscaleTransport(
                credentials,
                `/nodes?${params.toString()}`,
                V2.NodeSchema.ListNodesResponseSchema,
            );

            return {
                items: page.nodes,
                nextPageToken: page.nextPageToken,
            };
        },
    );

    return {nodes};
}

export async function getNode(
    id: string,
): Promise<V2.NodeSchema.Node> {
    return headscaleTransport(
        await getCredentials(),
        nodePath(id),
        V2.NodeSchema.NodeSchema,
    );
}

export async function updateNode(
    id: string,
    revision: string,
    input: V2.NodeSchema.UpdateNode,
): Promise<V2.NodeSchema.Node> {
    const data = V2.NodeSchema.UpdateNodeSchema.parse(input);

    return headscaleTransport(
        await getCredentials(),
        nodePath(id),
        V2.NodeSchema.NodeSchema,
        {
            method: "PATCH",
            headers: mutationHeaders(revision),
            body: JSON.stringify(data),
        },
    );
}

export async function renameNode(
    id: string,
    revision: string,
    name: string,
): Promise<V2.NodeSchema.Node> {
    return updateNode(id, revision, {name});
}

export async function expireNode(
    id: string,
    revision: string,
): Promise<V2.NodeSchema.Node> {
    return updateNode(id, revision, {
        expiry: "now",
    });
}

export async function disableNodeExpiry(
    id: string,
    revision: string,
): Promise<V2.NodeSchema.Node> {
    return updateNode(id, revision, {
        expiry: null,
    });
}

export async function setNodeExpiry(
    id: string,
    revision: string,
    expiry: string,
): Promise<V2.NodeSchema.Node> {
    return updateNode(id, revision, {expiry});
}

export async function setNodeTags(
    id: string,
    revision: string,
    input: V2.NodeSchema.SetNodeTags,
): Promise<V2.NodeSchema.Node> {
    const data = V2.NodeSchema.SetNodeTagsSchema.parse(input);

    return headscaleTransport(
        await getCredentials(),
        `${nodePath(id)}/tags`,
        V2.NodeSchema.NodeSchema,
        {
            method: "PUT",
            headers: mutationHeaders(revision),
            body: JSON.stringify(data),
        },
    );
}

export async function setNodeRoutes(
    id: string,
    revision: string,
    input: V2.NodeSchema.SetNodeRoutes,
): Promise<V2.NodeSchema.Node> {
    const data = V2.NodeSchema.SetNodeRoutesSchema.parse(input);

    return headscaleTransport(
        await getCredentials(),
        `${nodePath(id)}/routes`,
        V2.NodeSchema.NodeSchema,
        {
            method: "PUT",
            headers: mutationHeaders(revision),
            body: JSON.stringify(data),
        },
    );
}

export async function setNodeApproval(
    id: string,
    revision: string,
    input: V2.NodeSchema.SetNodeApproval,
): Promise<V2.NodeSchema.Node> {
    const data = V2.NodeSchema.SetNodeApprovalSchema.parse(input);

    return headscaleTransport(
        await getCredentials(),
        `${nodePath(id)}/approval`,
        V2.NodeSchema.NodeSchema,
        {
            method: "PUT",
            headers: mutationHeaders(revision),
            body: JSON.stringify(data),
        },
    );
}

export async function deleteNode(
    id: string,
    revision: string,
): Promise<void> {
    const validatedRevision = NodeRevisionSchema.parse(revision);

    await headscaleTransport(
        await getCredentials(),
        nodePath(id),
        z.undefined(),
        {
            method: "DELETE",
            headers: {
                "If-Match": `"${validatedRevision}"`,
            },
        },
    );
}