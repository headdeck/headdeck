import {z} from "zod";

export const AuthRequestIdSchema = z.string().regex(
    /^hskey-authreq-[a-f0-9]{24}$/,
    "Invalid authentication request ID.",
);

export const SSHCheckNodeReferenceSchema = z.object({
    id: z.string(),
    name: z.string(),
}).nullable();

export const AuthRequestSchema = z.object({
    id: AuthRequestIdSchema,
    kind: z.string(),
    hostname: z.string(),
    source: SSHCheckNodeReferenceSchema,
    destination: SSHCheckNodeReferenceSchema,
});

export const RegisterAuthRequestSchema = z.strictObject({
    userId: z.string().min(1).max(20),
});

export type AuthRequest = z.infer<typeof AuthRequestSchema>;
export type SSHCheckNodeReference = z.infer<typeof SSHCheckNodeReferenceSchema>;
export type RegisterAuthRequest = z.infer<typeof RegisterAuthRequestSchema>;