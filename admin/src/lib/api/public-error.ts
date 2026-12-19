import "server-only";

import {HeadscaleApiError} from "@/lib/api/headscale-transport";

// Only use this class for deliberately authored, non-sensitive messages.
export class PublicError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "PublicError";
    }
}

export function publicErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof PublicError) return error.message;
    if (error instanceof HeadscaleApiError) {
        switch (error.status) {
            case 401: return "Headscale rejected the API key. Sign in again.";
            case 403: return "The API key does not permit this operation.";
            case 404: return "The requested Headscale resource was not found.";
            case 409:
            case 412: return "The resource has changed. Refresh before continuing.";
            case 429: return "Headscale rate limit reached. Try again later.";
        }
    }
    return fallback;
}
