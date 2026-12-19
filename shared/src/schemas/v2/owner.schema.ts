import {z} from "zod";

export const OwnerUserSchema = z.object({
    id: z.string(),
    name: z.string(),
    loginName: z.string(),
    displayName: z.string(),
    email: z.string(),
});

export const UserReferenceSchema = z.object({
    id: z.string(),
    loginName: z.string(),
}).nullable();

export const UserOrTagsSchema = z.union([
    z.object({
        user: OwnerUserSchema,
        tags: z.array(z.string()).length(0),
    }),
    z.object({
        user: z.null(),
        tags: z.array(z.string()).min(1),
    }),
]);

export type OwnerUser = z.infer<typeof OwnerUserSchema>;

export type UserReference = z.infer<typeof UserReferenceSchema>;

export type UserOrTags = z.infer<typeof UserOrTagsSchema>;