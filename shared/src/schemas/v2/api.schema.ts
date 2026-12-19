import {z} from "zod";

export const ProblemSchema = z.object({
    type: z.string(),
    title: z.string(),
    status: z.number().int(),
    code: z.string(),
    detail: z.string(),
    requestId: z.string(),
    object: z.record(z.string(), z.unknown()).nullable(),
    errors: z.array(z.record(z.string(), z.unknown())),
    details: z.record(z.string(), z.unknown()),
});

export type Problem = z.infer<typeof ProblemSchema>;