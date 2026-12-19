import {z} from "zod";

import {OwnerUserSchema} from "./owner.schema.js";
import {PaginationResponseSchema} from "./pagination.schema.js";

const NullableDateTimeSchema = z.iso.datetime({
    offset: true,
}).nullable();

export const ApiKeyOwnerSchema = z.object({
    user: OwnerUserSchema,
    tags: z.array(z.string()).length(0),
}).nullable();

export const ApiKeySchema = z.object({
    id: z.string(),
    prefix: z.string(),
    owner: ApiKeyOwnerSchema,
    state: z.string(),
    expiry: NullableDateTimeSchema,
    created: NullableDateTimeSchema,
    lastSeen: NullableDateTimeSchema,
    revoked: NullableDateTimeSchema,
    removal: NullableDateTimeSchema,
});

export const ListApiKeysResponseSchema =
    PaginationResponseSchema.extend({
        apiKeys: z.array(ApiKeySchema),
    });

export const CreateApiKeySchema = z.strictObject({
    expiry: z.iso.datetime({
        offset: true,
    }),
    userId: z.string().max(20).optional(),
});

export const CreatedApiKeySchema = ApiKeySchema.extend({
    key: z.string(),
});

export type ApiKeyOwner = z.infer<typeof ApiKeyOwnerSchema>;
export type ApiKey = z.infer<typeof ApiKeySchema>;
export type ListApiKeysResponse = z.infer<typeof ListApiKeysResponseSchema>;
export type CreateApiKey = z.infer<typeof CreateApiKeySchema>;
export type CreatedApiKey = z.infer<typeof CreatedApiKeySchema>;