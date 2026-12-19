import {z} from "zod";

const PolicyETagSchema = z.string().regex(
    /^"[\x21\x23-\x7E]+"$/,
);

const CommonPolicySchema = z.object({
    policy: z.string(),
    updated: z.string().nullable(),
});

export const ManagedPolicySchema = z.discriminatedUnion(
    "apiGeneration",
    [
        CommonPolicySchema.extend({
            apiGeneration: z.literal("legacy"),
            mode: z.null(),
            path: z.null(),
            etag: z.null(),
        }),

        CommonPolicySchema.extend({
            apiGeneration: z.literal("native"),
            mode: z.string(),
            path: z.string(),
            etag: PolicyETagSchema,
        }),
    ],
);

export const PolicyMutationContextSchema =
    z.discriminatedUnion("apiGeneration", [
        z.strictObject({
            apiGeneration: z.literal("legacy"),
            originalPolicy: z.string(),
        }),

        z.strictObject({
            apiGeneration: z.literal("native"),
            etag: PolicyETagSchema,
        }),
    ]);

export type ManagedPolicy = z.infer<typeof ManagedPolicySchema>;
export type PolicyMutationContext = z.infer<typeof PolicyMutationContextSchema>;

export function getPolicyMutationContext(
    policy: ManagedPolicy,
): PolicyMutationContext {
    if (policy.apiGeneration === "native") {
        return {
            apiGeneration: "native",
            etag: policy.etag,
        };
    }

    return {
        apiGeneration: "legacy",
        originalPolicy: policy.policy,
    };
}