import "server-only";

import {PublicError, publicErrorMessage} from "@/lib/api/public-error";

import {NodeModel} from "@headdeck/shared";

import {
    getHeadscaleApiGeneration,
} from "@/lib/api/headscale-version";

import {
    HeadscaleApiError,
} from "@/lib/api/headscale-transport";

export async function validateNodeMutationContext(
    input: NodeModel.NodeMutationContext,
): Promise<NodeModel.NodeMutationContext> {
    const context =
        NodeModel.NodeMutationContextSchema.parse(input);

    const apiGeneration =
        await getHeadscaleApiGeneration();

    if (context.apiGeneration !== apiGeneration) {
        throw new PublicError(
            "The Headscale API version has changed. " +
            "Refresh the page before making changes.",
        );
    }

    return context;
}

export function getNodeMutationError(
    error: unknown,
    fallback: string,
): string {
    if (
        error instanceof HeadscaleApiError &&
        (
            error.status === 412 ||
            error.code === "precondition_failed"
        )
    ) {
        return (
            "This node has changed since you opened it. " +
            "Refresh the page and try again."
        );
    }

    return publicErrorMessage(error, fallback);
}