import {z} from "zod";

import {ApiGenerationSchema,} from "@/schemas/version.schema";
import {OwnerUserSchema, UserReferenceSchema,} from "@/schemas/v2/owner.schema";

export const ManagedNodeSchema = z.object({
    apiGeneration: ApiGenerationSchema,

    id: z.string(),
    name: z.string(),
    hostname: z.string(),
    fqdn: z.string().nullable(),

    user: OwnerUserSchema.nullable(),
    tags: z.array(z.string()),

    addresses: z.array(z.string()),

    connectedToControl: z.boolean(),

    lastSeen: z.iso.datetime({offset: true}).nullable(),
    expiry: z.iso.datetime({offset: true}).nullable(),
    expired: z.boolean(),
    created: z.iso.datetime({offset: true}),

    clientVersion: z.string().nullable(),
    updateAvailable: z.boolean().nullable(),
    os: z.string().nullable(),

    enabledRoutes: z.array(z.string()),
    advertisedRoutes: z.array(z.string()),
    servingRoutes: z.array(z.string()).nullable(),

    ephemeral: z.boolean().nullable(),
    approved: z.boolean().nullable(),

    registerMethod: z.string(),

    authKeyId: z.string().nullable(),
    createdBy: UserReferenceSchema,

    machineKey: z.string(),
    nodeKey: z.string(),
    discoKey: z.string(),

    attributes: z.record(z.string(), z.string()).nullable(),

    revision: z.string().nullable(),

    problems: z.array(z.string()).nullable(),
});

export const ManagedNodeListSchema = z.object({
    nodes: z.array(ManagedNodeSchema),
});

export const NodeMutationContextSchema = z.discriminatedUnion(
    "apiGeneration",
    [
        z.object({
            apiGeneration: z.literal("legacy"),
            revision: z.null(),
        }),
        z.object({
            apiGeneration: z.literal("native"),
            revision: z.string().regex(/^[\x21\x23-\x7E]+$/),
        }),
    ],
);

export type NodeMutationContext = z.infer<typeof NodeMutationContextSchema>;

export function getNodeMutationContext(
    node: ManagedNode,
): NodeMutationContext {
    return NodeMutationContextSchema.parse({
        apiGeneration: node.apiGeneration,
        revision: node.revision,
    });
}

export type ManagedNode = z.infer<typeof ManagedNodeSchema>;
export type ManagedNodeList = z.infer<typeof ManagedNodeListSchema>;