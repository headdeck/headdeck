import "server-only";

import {z} from "zod";

import {HEADSCALE_API_PREFIXES, V2, VersionSchema} from "@headdeck/shared";

export class HeadscaleApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
        public readonly code?: string,
        public readonly problem?: V2.ApiSchema.Problem,
    ) {
        super(message);
        this.name = "HeadscaleApiError";
    }
}

export type HeadscaleTransportOptions = {
    apiKey: string;
    apiGeneration: VersionSchema.ApiGeneration;
};

function parseLegacyError(data: unknown): string | undefined {
    if (typeof data !== "object" || data === null) {
        return undefined;
    }

    if ("message" in data && typeof data.message === "string") {
        return data.message;
    }

    if ("error" in data && typeof data.error === "string") {
        return data.error;
    }

    return undefined;
}

async function parseApiError(
    response: Response,
    apiGeneration: VersionSchema.ApiGeneration,
): Promise<HeadscaleApiError> {
    const fallback =
        `Headscale API request failed (${response.status})`;

    let data: unknown;

    try {
        data = await response.json();
    } catch {
        return new HeadscaleApiError(
            response.status,
            fallback,
        );
    }

    if (apiGeneration === "native") {
        const parsed = V2.ApiSchema.ProblemSchema.safeParse(data);

        if (parsed.success) {
            const problem = parsed.data;

            return new HeadscaleApiError(
                response.status,
                problem.detail || problem.title || fallback,
                problem.code,
                problem,
            );
        }
    }

    const message = parseLegacyError(data);

    return new HeadscaleApiError(
        response.status,
        message ? `${fallback}: ${message}` : fallback,
    );
}

export async function headscaleTransport<T extends z.ZodType>(
    credentials: HeadscaleTransportOptions,
    path: string,
    schema: T,
    options: RequestInit = {},
): Promise<z.output<T>> {
    const baseUrl = process.env.HEADSCALE_URL;

    if (!baseUrl) {
        throw new Error("HEADSCALE_URL is not configured");
    }

    if (!path.startsWith("/") || path.startsWith("//")) {
        throw new Error(
            "Headscale API path must be relative to the configured origin",
        );
    }

    const prefix =
        HEADSCALE_API_PREFIXES[credentials.apiGeneration];

    const url = new URL(
        `${prefix}${path}`,
        baseUrl,
    );

    if (
        url.origin !== new URL(baseUrl).origin ||
        !url.pathname.startsWith(`${prefix}/`)
    ) {
        throw new Error("Invalid Headscale API path");
    }

    const requestHeaders = new Headers(options.headers);

    requestHeaders.set(
        "Authorization",
        `Bearer ${credentials.apiKey}`,
    );

    requestHeaders.set(
        "Accept",
        "application/json, application/problem+json",
    );

    const response = await fetch(url, {
        ...options,
        headers: requestHeaders,
        cache: "no-store",
        redirect: "error",
        signal: options.signal ?? AbortSignal.timeout(30000),
    });

    if (!response.ok) {
        throw await parseApiError(
            response,
            credentials.apiGeneration,
        );
    }

    if (response.status === 204) {
        return schema.parse(undefined);
    }

    const data: unknown = await response.json();

    return schema.parse(data);
}