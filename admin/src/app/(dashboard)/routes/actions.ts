"use server";

import {revalidatePath} from "next/cache";

import {NodeModel, RouteSchema} from "@headdeck/shared";

import {setApprovedRoutes} from "@/lib/api/routes";

import * as NativeNodes from "@/lib/api/v2/nodes";

import {
    validateNodeMutationContext,
    getNodeMutationError,
} from "@/lib/api/node-mutation";

type ActionResult =
    | {success: true}
    | {success: false; error: string};

export async function setApprovedRoutesAction(
    input: RouteSchema.SetApprovedRoutes,
    context: NodeModel.NodeMutationContext,
): Promise<ActionResult> {
    const parsed =
        RouteSchema.SetApprovedRoutesSchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false,
            error: parsed.error.issues[0]?.message
                ?? "Invalid route configuration.",
        };
    }

    try {
        const target =
            await validateNodeMutationContext(context);

        if (target.apiGeneration === "native") {
            await NativeNodes.setNodeRoutes(
                parsed.data.nodeId,
                target.revision,
                {routes: parsed.data.routes},
            );
        } else {
            await setApprovedRoutes(parsed.data);
        }

        revalidatePath("/");
        revalidatePath("/routes");
        revalidatePath("/nodes");

        return {success: true};
    } catch (error) {
        return {
            success: false,
            error: getNodeMutationError(
                error,
                "Failed to update approved routes.",
            ),
        };
    }
}