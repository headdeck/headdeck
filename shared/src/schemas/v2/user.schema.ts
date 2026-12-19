import {z} from "zod";

import {PaginationResponseSchema} from "./pagination.schema.js";

export const NodeReferenceSchema = z.object({
    id: z.string(),
    name: z.string(),
});

export const UserSchema = z.object({
    id: z.string(),
    name: z.string(),
    loginName: z.string(),
    displayName: z.string(),
    email: z.string(),
    profilePicUrl: z.string(),
    provider: z.string(),
    providerId: z.string(),
    nodeCount: z.number().int().nonnegative(),
    nodes: z.array(NodeReferenceSchema),
    created: z.iso.datetime({offset: true}),
});

export const ListUsersResponseSchema =
    PaginationResponseSchema.extend({
        users: z.array(UserSchema),
    });

export const CreateUserSchema = z.strictObject({
    name: z.string().min(1).max(254),
    displayName: z.string().max(128).optional(),
    email: z.string().max(254).optional(),
    profilePicUrl: z.string().max(2048).optional(),
});

export const UpdateUserSchema = z.strictObject({
    name: z.string().min(1).max(254).optional(),
    displayName: z.string().max(128).optional(),
    email: z.string().max(254).optional(),
    profilePicUrl: z.string().max(2048).optional(),
});

export const DeletedUserSchema = z.object({
    nodes: z.array(NodeReferenceSchema),
    authKeyCount: z.number().int().nonnegative(),
    apiKeyCount: z.number().int().nonnegative(),
    expect: z.string(),
});

export type NodeReference = z.infer<typeof NodeReferenceSchema>;
export type User = z.infer<typeof UserSchema>;
export type ListUsersResponse = z.infer<typeof ListUsersResponseSchema>;
export type CreateUser = z.infer<typeof CreateUserSchema>;
export type UpdateUser = z.infer<typeof UpdateUserSchema>;
export type DeletedUser = z.infer<typeof DeletedUserSchema>;