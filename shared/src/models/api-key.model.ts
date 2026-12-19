import {z} from "zod";

import {ApiGenerationSchema} from "@/schemas/version.schema";
import {OwnerUserSchema} from "@/schemas/v2/owner.schema";

export const ManagedApiKeySchema = z.object({
    apiGeneration: ApiGenerationSchema,

    id: z.string(),
    prefix: z.string(),

    owner: OwnerUserSchema.nullable(),

    state: z.string(),

    expiry: z.string().nullable(),
    created: z.string().nullable(),
    lastSeen: z.string().nullable(),

    revoked: z.string().nullable(),
    removal: z.string().nullable(),
});

export const ManagedApiKeyListSchema = z.object({
    apiKeys: z.array(ManagedApiKeySchema),
});

export type ManagedApiKey = z.infer<typeof ManagedApiKeySchema>;
export type ManagedApiKeyList = z.infer<typeof ManagedApiKeyListSchema>;