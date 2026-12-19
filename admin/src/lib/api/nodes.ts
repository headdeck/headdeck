import "server-only";

import {z} from "zod";
import {NodeSchema} from "@headdeck/shared";

import {headscaleRequest} from "@/lib/api/headscale-client";

import {
    NodeModel,
    normalizeLegacyNode,
    normalizeNativeNode,
} from "@headdeck/shared";

import {
    getHeadscaleApiGeneration,
} from "@/lib/api/headscale-version";

import * as NativeNodes from "@/lib/api/v2/nodes";

export async function listNodes(): Promise<NodeSchema.ListNodesResponse> {
    return headscaleRequest(
        "/node",
        NodeSchema.ListNodesResponseSchema,
    );
}

export async function listNodeSummaries(): Promise<NodeSchema.NodeSummary[]> {
    const {nodes} = await listNodes();

    return nodes.map((node) =>
        NodeSchema.NodeSummarySchema.parse(node),
    );
}

export async function renameNode(
    input: NodeSchema.RenameNode,
): Promise<z.infer<typeof NodeSchema.RenameNodeResponseSchema>> {
    const {id, newName} = NodeSchema.RenameNodeSchema.parse(input);

    return headscaleRequest(
        `/node/${encodeURIComponent(id)}/rename/${encodeURIComponent(newName)}`,
        NodeSchema.RenameNodeResponseSchema,
        {
            method: "POST",
        },
    );
}

export async function expireNode(
    input: NodeSchema.ExpireNode,
): Promise<z.infer<typeof NodeSchema.ExpireNodeResponseSchema>> {
    const {id} = NodeSchema.ExpireNodeSchema.parse(input);

    return headscaleRequest(
        `/node/${encodeURIComponent(id)}/expire`,
        NodeSchema.ExpireNodeResponseSchema,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({}),
        },
    );
}

export async function setNodeTags(
    input: NodeSchema.SetNodeTags,
): Promise<z.infer<typeof NodeSchema.SetNodeTagsResponseSchema>> {
    const {id, tags} = NodeSchema.SetNodeTagsSchema.parse(input);

    return headscaleRequest(
        `/node/${encodeURIComponent(id)}/tags`,
        NodeSchema.SetNodeTagsResponseSchema,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({tags}),
        },
    );
}

export async function deleteNode(
    input: NodeSchema.DeleteNode,
): Promise<NodeSchema.DeleteNodeResponse> {
    const {id} = NodeSchema.DeleteNodeSchema.parse(input);

    return headscaleRequest(
        `/node/${encodeURIComponent(id)}`,
        NodeSchema.DeleteNodeResponseSchema,
        {
            method: "DELETE",
        },
    );
}

export async function registerNode(
    input: NodeSchema.RegisterNode,
): Promise<NodeSchema.RegisterNodeResponse> {
    const data = NodeSchema.RegisterNodeSchema.parse(input);

    return headscaleRequest(
        "/auth/register",
        NodeSchema.RegisterNodeResponseSchema,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        },
    );
}

export async function listManagedNodes(): Promise<NodeModel.ManagedNodeList> {
    const apiGeneration = await getHeadscaleApiGeneration();

    if (apiGeneration === "native") {
        const {nodes} = await NativeNodes.listNodes();

        return {
            nodes: nodes.map(normalizeNativeNode),
        };
    }

    const {nodes} = await listNodes();

    const now = Date.now();

    return {
        nodes: nodes.map(
            (node) => normalizeLegacyNode(node, now),
        ),
    };
}