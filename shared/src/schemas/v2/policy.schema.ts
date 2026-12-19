import {z} from "zod";

export const PolicySchema = z.object({
    policy: z.string(),

    updated: z.iso.datetime({
        offset: true,
    }).nullable(),

    mode: z.string(),
    path: z.string(),
});

export const SetPolicySchema = z.strictObject({
    policy: z.string(),
});

export type Policy = z.infer<typeof PolicySchema>;
export type SetPolicy = z.infer<typeof SetPolicySchema>;