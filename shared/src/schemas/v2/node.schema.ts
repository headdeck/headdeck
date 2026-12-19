import {z} from "zod";

import {UserOrTagsSchema, UserReferenceSchema} from "./owner.schema.js";
import {PaginationResponseSchema} from "./pagination.schema.js";

export const NodeSchema = z.object({
    id: z.string(),
    name: z.string(),
    hostname: z.string(),
    fqdn: z.string(),

    owner: UserOrTagsSchema,

    addresses: z.array(z.string()),

    connectedToControl: z.boolean(),

    lastSeen: z.iso.datetime({offset: true}).nullable(),
    expiry: z.iso.datetime({offset: true}).nullable(),
    expired: z.boolean(),
    created: z.iso.datetime({offset: true}),

    clientVersion: z.string(),
    updateAvailable: z.boolean(),
    os: z.string(),

    enabledRoutes: z.array(z.string()),
    advertisedRoutes: z.array(z.string()),
    servingRoutes: z.array(z.string()),

    ephemeral: z.boolean(),
    approved: z.boolean(),

    registerMethod: z.string(),

    authKeyId: z.string().nullable(),
    createdBy: UserReferenceSchema,

    machineKey: z.string(),
    nodeKey: z.string(),
    discoKey: z.string(),

    attributes: z.record(z.string(), z.string()),

    revision: z.string(),

    problems: z.array(z.string()),
});

export const ListNodesResponseSchema =
    PaginationResponseSchema.extend({
        nodes: z.array(NodeSchema),
    });

export type Node = z.infer<typeof NodeSchema>;

export type ListNodesResponse = z.infer<
    typeof ListNodesResponseSchema
>;

export const UpdateNodeSchema = z.strictObject({
    name: z.string().max(63).optional(),

    expiry: z.union([
        z.iso.datetime({offset: true}),
        z.literal("now"),
        z.null(),
    ]).optional(),
}).refine(
    (data) =>
        data.name !== undefined ||
        data.expiry !== undefined,
    {
        message: "At least one field must be provided",
    },
);

export const SetNodeTagsSchema = z.strictObject({
    tags: z.array(z.string()).min(1).max(256),
});

export const SetNodeRoutesSchema = z.strictObject({
    routes: z.array(z.string()).max(4096),
});

export const SetNodeApprovalSchema = z.strictObject({
    approved: z.boolean(),
});

export type UpdateNode = z.infer<typeof UpdateNodeSchema>;
export type SetNodeTags = z.infer<typeof SetNodeTagsSchema>;
export type SetNodeRoutes = z.infer<typeof SetNodeRoutesSchema>;
export type SetNodeApproval = z.infer<typeof SetNodeApprovalSchema>;