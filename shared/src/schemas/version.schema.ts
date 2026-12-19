import {z} from "zod";

export const GoInfoSchema = z.object({
    version: z.string(),
    os: z.string(),
    arch: z.string(),
});

export const VersionSchema = z.object({
    version: z.string(),
    commit: z.string(),
    buildTime: z.string(),
    go: GoInfoSchema,
    dirty: z.boolean(),
});

export const ApiGenerationSchema = z.enum([
    "legacy",
    "native",
]);

export type GoInfo = z.infer<typeof GoInfoSchema>;

export type Version = z.infer<typeof VersionSchema>;

export type ApiGeneration = z.infer<typeof ApiGenerationSchema>;