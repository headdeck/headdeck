"use server";

import {revalidatePath} from "next/cache";

import {NodeModel, NodeSchema} from "@headdeck/shared";

import {deleteNode, expireNode, registerNode, renameNode, setNodeTags,} from "@/lib/api/nodes";

import * as NativeNodes from "@/lib/api/v2/nodes";

import {getNodeMutationError, validateNodeMutationContext,} from "@/lib/api/node-mutation";

type ActionResult =
    | { success: true }
    | { success: false; error: string };

function refreshNodes(): void {
    revalidatePath("/");
    revalidatePath("/nodes");
    revalidatePath("/users");
}

export async function renameNodeAction(
    input: NodeSchema.RenameNode,
    context: NodeModel.NodeMutationContext,
): Promise<ActionResult> {
    const parsed = NodeSchema.RenameNodeSchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false,
            error: parsed.error.issues[0]?.message
                ?? "Invalid node name",
        };
    }

    try {
        const target =
            await validateNodeMutationContext(context);

        if (target.apiGeneration === "native") {
            await NativeNodes.renameNode(
                parsed.data.id,
                target.revision,
                parsed.data.newName,
            );
        } else {
            await renameNode(parsed.data);
        }

        refreshNodes();

        return {success: true};
    } catch (error) {
        return {
            success: false,
            error: getNodeMutationError(
                error,
                "Unable to rename node. Please try again.",
            ),
        };
    }
}

export async function expireNodeAction(
    input: NodeSchema.ExpireNode,
    context: NodeModel.NodeMutationContext,
): Promise<ActionResult> {
    const parsed = NodeSchema.ExpireNodeSchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false,
            error: parsed.error.issues[0]?.message
                ?? "Invalid node ID",
        };
    }

    try {
        const target =
            await validateNodeMutationContext(context);

        if (target.apiGeneration === "native") {
            await NativeNodes.expireNode(
                parsed.data.id,
                target.revision,
            );
        } else {
            await expireNode(parsed.data);
        }

        refreshNodes();

        return {success: true};
    } catch (error) {
        return {
            success: false,
            error: getNodeMutationError(
                error,
                "Unable to expire node. Please try again.",
            ),
        };
    }
}

export async function setNodeTagsAction(
    input: NodeSchema.SetNodeTags,
    context: NodeModel.NodeMutationContext,
    confirmOwnershipChange: boolean = false,
): Promise<ActionResult> {
    const parsed = NodeSchema.SetNodeTagsSchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false,
            error: parsed.error.issues[0]?.message
                ?? "Invalid node tags",
        };
    }

    try {
        const target =
            await validateNodeMutationContext(context);

        if (target.apiGeneration === "native") {
            const current = await NativeNodes.getNode(
                parsed.data.id,
            );

            if (current.revision !== target.revision) {
                return {
                    success: false,
                    error:
                        "This node has changed. " +
                        "Refresh the page and try again.",
                };
            }

            if (
                current.owner.user !== null &&
                confirmOwnershipChange !== true
            ) {
                return {
                    success: false,
                    error:
                        "You must confirm the change " +
                        "to tag-based ownership.",
                };
            }

            await NativeNodes.setNodeTags(
                parsed.data.id,
                target.revision,
                {tags: parsed.data.tags},
            );
        } else {
            await setNodeTags(parsed.data);
        }

        refreshNodes();

        return {success: true};
    } catch (error) {
        return {
            success: false,
            error: getNodeMutationError(
                error,
                "Unable to update node tags.",
            ),
        };
    }
}

export async function deleteNodeAction(
    input: NodeSchema.DeleteNode,
    context: NodeModel.NodeMutationContext,
): Promise<ActionResult> {
    const parsed = NodeSchema.DeleteNodeSchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false,
            error: parsed.error.issues[0]?.message
                ?? "Invalid node ID",
        };
    }

    try {
        const target =
            await validateNodeMutationContext(context);

        if (target.apiGeneration === "native") {
            await NativeNodes.deleteNode(
                parsed.data.id,
                target.revision,
            );
        } else {
            await deleteNode(parsed.data);
        }

        refreshNodes();

        return {success: true};
    } catch (error) {
        return {
            success: false,
            error: getNodeMutationError(
                error,
                "Unable to delete node. Please try again.",
            ),
        };
    }
}

export async function registerNodeAction(
    input: NodeSchema.RegisterNode,
): Promise<ActionResult> {
    const parsed = NodeSchema.RegisterNodeSchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false,
            error: parsed.error.issues[0]?.message
                ?? "Invalid registration details.",
        };
    }

    try {
        await registerNode(parsed.data);

        refreshNodes();

        return {success: true};
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error
                ? error.message
                : "Unable to register device. Please try again.",
        };
    }
}