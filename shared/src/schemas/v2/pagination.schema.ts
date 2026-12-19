import {z} from "zod";

export const PaginationRequestSchema = z.object({
    pageSize: z.number().int().min(1).max(1000).optional(),
    pageToken: z.string().optional(),
});

export const PaginationResponseSchema = z.object({
    nextPageToken: z.string().optional(),
});

export type PaginationRequest = z.infer<
    typeof PaginationRequestSchema
>;

export type PaginationResponse = z.infer<
    typeof PaginationResponseSchema
>;