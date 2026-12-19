import {z} from "zod";

import {ApiGenerationSchema} from "@/schemas/version.schema";
import {OwnerUserSchema, UserReferenceSchema} from "@/schemas/v2/owner.schema";

export const ManagedAuthKeySchema = z.object({
    apiGeneration: ApiGenerationSchema,

    id: z.string(),
    prefix: z.string().nullable(),
    description: z.string().nullable(),

    user: OwnerUserSchema.nullable(),
    tags: z.array(z.string()),

    createdBy: UserReferenceSchema,

    state: z.string(),

    used: z.boolean(),
    firstUsed: z.string().nullable(),

    reusable: z.boolean(),
    preapproved: z.boolean().nullable(),
    ephemeral: z.boolean(),

    expiry: z.string().nullable(),
    created: z.string().nullable(),
    revoked: z.string().nullable(),
    removal: z.string().nullable(),
});

export const ManagedAuthKeyListSchema = z.object({
    authKeys: z.array(ManagedAuthKeySchema),
});

export type ManagedAuthKey = z.infer<typeof ManagedAuthKeySchema>;
export type ManagedAuthKeyList = z.infer<typeof ManagedAuthKeyListSchema>;