"use server";

import {PublicError, publicErrorMessage} from "@/lib/api/public-error";

import {z} from "zod";
import {revokeApiKey} from "@/lib/api/v2/api-keys";
import {revalidatePath} from "next/cache";
import {ApiKeySchema} from "@headdeck/shared";
import {createManagedApiKey, deleteApiKey, expireApiKey,} from "@/lib/api/api-keys";
import {assertNotCurrentManagedApiKey} from "@/lib/api/api-key-protection";

type ActionResult =
    | { success: true }
    | { success: false; error: string };

type CreateResult =
    | { success: true; apiKey: string }
    | { success: false; error: string };

function errorMessage(error: unknown): string {
    return publicErrorMessage(error, "API key operation failed. Refresh and check the key status before retrying.");
}

export async function createApiKeyAction(
    input: ApiKeySchema.CreateApiKey,
): Promise<CreateResult> {
    const parsed = ApiKeySchema.CreateApiKeySchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false,
            error: "Invalid API key expiration.",
        };
    }

    try {
        const result = await createManagedApiKey(parsed.data);

        revalidatePath("/api-keys");

        return {
            success: true,
            apiKey: result.apiKey,
        };
    } catch (error) {
        return {
            success: false,
            error: errorMessage(error),
        };
    }
}

const MutationSchema = z.object({
    id: z.string().regex(/^\d+$/),
    apiGeneration: z.enum(["legacy", "native"]),
    prefix: z.string().min(1),
});
type Mutation = z.infer<typeof MutationSchema>;

async function mutate(input: Mutation, operation: "expire" | "delete"): Promise<ActionResult> {
    try {
        const data = MutationSchema.parse(input);
        const target = await assertNotCurrentManagedApiKey(data.id);
        if (target.apiGeneration !== data.apiGeneration || target.prefix !== data.prefix) {
            throw new PublicError("API key information changed. Refresh and try again.");
        }
        if (target.apiGeneration === "native") {
            if (operation !== "delete" || target.state !== "valid") {
                throw new PublicError("Only valid native API keys can be revoked here.");
            }
            await revokeApiKey(target.id);
        } else if (operation === "expire") {
            if (target.state !== "valid") throw new PublicError("API key is not active.");
            await expireApiKey({prefix: target.prefix});
        } else {
            await deleteApiKey({prefix: target.prefix});
        }
        revalidatePath("/api-keys");
        return {success: true};
    } catch (error) {
        return {success: false, error: errorMessage(error)};
    }
}

export async function expireApiKeyAction(input: Mutation): Promise<ActionResult> {
    return mutate(input, "expire");
}

export async function deleteApiKeyAction(input: Mutation): Promise<ActionResult> {
    return mutate(input, "delete");
}
