"use server";

import {publicErrorMessage} from "@/lib/api/public-error";

import {revalidatePath} from "next/cache";
import {parsePolicyDocument, PolicySchema, PolicyModel, VersionSchema} from "@headdeck/shared";
import {z} from "zod";
import {setManagedPolicy, PolicyConflictError, PolicyReadOnlyError} from "@/lib/api/managed-policy";
import {getHeadscaleApiGeneration} from "@/lib/api/headscale-version";
import {getHeadscaleApiKey} from "@/lib/credential-helper";
import * as NativePolicy from "@/lib/api/v2/policy";
import {headscaleTransport, HeadscaleApiError} from "@/lib/api/headscale-transport";

const PublishSchema = z.object({
    context: PolicyModel.PolicyMutationContextSchema,
    draft: z.string(),
});

const PolicyErrorsSchema = z.object({
    policyErrors: z.array(z.object({
        message: z.string(),
        line: z.number().optional(),
        column: z.number().optional(),
    })).optional(),
    failedTestCount: z.number().optional(),
});

type PublishPolicyResult =
    | {success: true; policy: PolicyModel.ManagedPolicy}
    | {success: false; error: string; conflict?: boolean};

export async function publishPolicyAction(input: z.input<typeof PublishSchema>): Promise<PublishPolicyResult> {
    const parsed = PublishSchema.safeParse(input);
    if (!parsed.success) return {success: false, error: "Invalid policy publishing request."};
    const {context, draft} = parsed.data;
    try {
        try {
            PolicySchema.SetPolicySchema.parse({policy: draft});
            parsePolicyDocument(draft);
        } catch {
            return {success: false, error: "Invalid policy document. Check the policy syntax and fields."};
        }
        if (context.apiGeneration === "legacy" && context.originalPolicy === draft) {
            return {success: false, error: "There are no changes to publish."};
        }
        const policy = await setManagedPolicy(draft, context);
        revalidatePath("/access-policies");
        return {success: true, policy};
    } catch (error) {
        if (error instanceof PolicyConflictError) {
            return {success: false, conflict: true, error: error.message};
        }
        if (error instanceof HeadscaleApiError && error.code === "policy_invalid") {
            const details = PolicyErrorsSchema.safeParse(error.problem?.details);
            const messages = details.success ? (details.data.policyErrors ?? []).map(issue =>
                `${issue.line !== undefined ? `Line ${issue.line}${issue.column !== undefined ? `, column ${issue.column}` : ""}: ` : ""}${issue.message}`
            ) : [];
            if (details.success && details.data.failedTestCount) messages.push(`${details.data.failedTestCount} policy tests failed.`);
            return {success: false, error: ["Headscale rejected the policy.", ...messages].join("\n").slice(0, 8192)};
        }
        if (error instanceof PolicyReadOnlyError) return {success: false, error: error.message};
        if (context.apiGeneration === "legacy" && error instanceof HeadscaleApiError && error.status === 400) return {success: false, error: error.message.slice(0, 4096)};
        return {success: false, error: publicErrorMessage(error, "Failed to publish policy. Check the current policy before retrying.")};
    }
}

const ValidateSchema = z.strictObject({
    apiGeneration: VersionSchema.ApiGenerationSchema,
    draft: z.string(),
});

export async function validatePolicyAction(input: z.input<typeof ValidateSchema>): Promise<{success: true} | {success: false; error: string}> {
    const parsed = ValidateSchema.safeParse(input);
    if (!parsed.success) return {success: false, error: "Invalid validation request."};
    const {apiGeneration, draft} = parsed.data;
    try {
        if (await getHeadscaleApiGeneration() !== apiGeneration) {
            return {success: false, error: "Headscale API version changed. Refresh the page."};
        }
        if (apiGeneration === "native") {
            await NativePolicy.validatePolicy({policy: draft});
        } else {
            await headscaleTransport({apiKey: await getHeadscaleApiKey(), apiGeneration}, "/policy/check", z.object({}), {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({policy: draft}),
            });
        }
        return {success: true};
    } catch (error) {
        if (error instanceof HeadscaleApiError && error.code === "policy_invalid") {
            const details = PolicyErrorsSchema.safeParse(error.problem?.details);
            const messages = details.success ? (details.data.policyErrors ?? []).map(issue =>
                `${issue.line !== undefined ? `Line ${issue.line}${issue.column !== undefined ? `, column ${issue.column}` : ""}: ` : ""}${issue.message}`
            ) : [];
            if (details.success && details.data.failedTestCount) messages.push(`${details.data.failedTestCount} policy tests failed.`);
            return {success: false, error: ["Headscale rejected the policy.", ...messages].join("\n").slice(0, 8192)};
        }
        if (apiGeneration === "legacy" && error instanceof HeadscaleApiError && error.status === 400) return {success: false, error: error.message.slice(0, 4096)};
        return {success: false, error: publicErrorMessage(error, "Failed to validate policy.")};
    }
}
