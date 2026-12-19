import type {ApiGeneration} from "@/schemas/version.schema";

export const HEADSCALE_API_PREFIXES = {
    legacy: "/api/v1",
    native: "/api/headscale/v0",
} as const satisfies Record<ApiGeneration, string>;

export function detectApiGeneration(
    version: string,
): ApiGeneration | null {
    const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/
        .exec(version.trim());

    if (!match) {
        return null;
    }

    const major = Number(match[1]);
    const minor = Number(match[2]);

    if (major !== 0) {
        return null;
    }

    switch (minor) {
        case 29:
            return "legacy";

        case 30:
            return "native";

        default:
            return null;
    }
}