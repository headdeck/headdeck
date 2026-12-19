"use server";

import {z} from "zod";
import {revalidatePath} from "next/cache";
import {V2, VersionSchema} from "@headdeck/shared";
import {listUsers} from "@/lib/api/users";
import {getHeadscaleApiGeneration} from "@/lib/api/headscale-version";
import {AuthRequestUnavailableError, registerManagedAuthRequest, approveManagedAuthRequest, rejectManagedAuthRequest} from "@/lib/api/registration";

const InputSchema = z.discriminatedUnion("action", [
    z.strictObject({action: z.literal("register"), id: z.string().regex(/^hskey-authreq-[A-Za-z0-9_-]+$/), apiGeneration: VersionSchema.ApiGenerationSchema, userId: z.string().regex(/^\d+$/)}),
    z.strictObject({action: z.enum(["approve", "reject"]), id: V2.AuthRequestSchema.AuthRequestIdSchema, apiGeneration: z.literal("native")}),
]);

type Result = {success: true; approved?: boolean | null} | {success: false; error: string; unavailable?: boolean};

export async function answerAuthRequestAction(input: z.input<typeof InputSchema>): Promise<Result> {
    const parsed = InputSchema.safeParse(input);
    if (!parsed.success) return {success: false, error: "Invalid authentication request details."};
    const data = parsed.data;
    try {
        if (await getHeadscaleApiGeneration() !== data.apiGeneration) return {success: false, error: "The API version changed. Reload this page."};
        if (data.action === "register") {
            const {users} = await listUsers();
            const user = users.find(item => item.id === data.userId);
            if (!user) return {success: false, error: "Select a valid Headscale user."};
            const node = await registerManagedAuthRequest(data.id, user, data.apiGeneration);
            revalidatePath("/");
            revalidatePath("/nodes");
            revalidatePath("/users");
            return {success: true, approved: node.approved};
        }
        if (data.action === "approve") await approveManagedAuthRequest(data.id);
        else await rejectManagedAuthRequest(data.id);
        return {success: true};
    } catch (error) {
        if (error instanceof AuthRequestUnavailableError) return {success: false, error: error.message, unavailable: true};
        return {success: false, error: "Unable to confirm the result. Check the request or device status before trying again."};
    }
}

const ManualRegistrationSchema = z.strictObject({
    id: z.string().trim().min(1).max(256),
    userId: z.string().regex(/^\d+$/),
});

export async function registerManualDeviceAction(
    input: z.input<typeof ManualRegistrationSchema>,
): Promise<Result> {
    const parsed = ManualRegistrationSchema.safeParse(input);
    if (!parsed.success) {
        return {success: false, error: "Invalid registration details."};
    }

    try {
        const apiGeneration = await getHeadscaleApiGeneration();
        return await answerAuthRequestAction({
            action: "register",
            id: parsed.data.id,
            userId: parsed.data.userId,
            apiGeneration,
        });
    } catch {
        return {success: false, error: "Unable to confirm registration. Check device status before trying again."};
    }
}
