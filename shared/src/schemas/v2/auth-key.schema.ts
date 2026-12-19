import {z} from "zod";

import {UserOrTagsSchema, UserReferenceSchema} from "./owner.schema.js";
import {PaginationResponseSchema} from "./pagination.schema.js";

const NullableDateTimeSchema = z.iso.datetime({
    offset: true,
}).nullable();

export const AuthKeySchema = z.object({
    id: z.string(),
    prefix: z.string(),
    description: z.string(),

    owner: UserOrTagsSchema,
    createdBy: UserReferenceSchema,

    state: z.string(),

    used: z.boolean(),
    firstUsed: NullableDateTimeSchema,

    reusable: z.boolean(),
    preapproved: z.boolean(),
    ephemeral: z.boolean(),

    expiry: NullableDateTimeSchema,
    created: NullableDateTimeSchema,
    revoked: NullableDateTimeSchema,
    removal: NullableDateTimeSchema,
});

export const ListAuthKeysResponseSchema =
    PaginationResponseSchema.extend({
        authKeys: z.array(AuthKeySchema),
    });

export const CreateAuthKeySchema = z.strictObject({
    description: z.string().max(50).optional(),

    userId: z.string().min(1).max(20).optional(),

    tags: z.array(
        z.string().min(1),
    ).min(1).max(256).optional(),

    reusable: z.boolean().optional(),
    preapproved: z.boolean().optional(),
    ephemeral: z.boolean().optional(),

    expiry: z.iso.datetime({
        offset: true,
    }),
}).refine(
    (data) =>
        (data.userId !== undefined) !==
        (data.tags !== undefined),
    {
        message: "Exactly one of userId and tags is required.",
    },
);

export const CreatedAuthKeySchema = AuthKeySchema.extend({
    key: z.string(),
});

export type AuthKey = z.infer<typeof AuthKeySchema>;
export type ListAuthKeysResponse = z.infer<typeof ListAuthKeysResponseSchema>;
export type CreateAuthKey = z.infer<typeof CreateAuthKeySchema>;
export type CreatedAuthKey = z.infer<typeof CreatedAuthKeySchema>;