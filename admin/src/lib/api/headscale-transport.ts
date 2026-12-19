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

export type HeadscaleTransportCredentials = {
    apiKey: string;
    apiGeneration: VersionSchema.ApiGeneration;
};

export type HeadscaleResponse<T> = {
    data: T;
    headers: Headers;
    status: number;
};

function parseLegacyError(
    payload: unknown,
): string | undefined {
    if (
        typeof payload !== "object" ||
        payload === null
    ) {
        return undefined;
    }

    const error = payload as Record<string, unknown>;

    if (typeof error.message === "string") {
        return error.message;
    }

    if (typeof error.error === "string") {
        return error.error;
    }

    return undefined;
}

async function parseApiError(
    response: Response,
    apiGeneration: VersionSchema.ApiGeneration,
): Promise<HeadscaleApiError> {
    const fallback =
        `Headscale API request failed (${response.status})`;

    let payload: unknown;

    try {
        payload = await response.json();
    } catch {
        return new HeadscaleApiError(
            response.status,
            fallback,
        );
    }

    if (apiGeneration === "native") {
        const result =
            V2.ApiSchema.ProblemSchema.safeParse(payload);

        if (result.success) {
            const problem = result.data;

            return new HeadscaleApiError(
                response.status,
                problem.detail ||
                problem.title ||
                fallback,
                problem.code,
                problem,
            );
        }
    }

    return new HeadscaleApiError(
        response.status,
        parseLegacyError(payload) || fallback,
    );
}

export async function headscaleTransportWithMetadata<
    T extends z.ZodType,
>(
    credentials: HeadscaleTransportCredentials,
    path: string,
    schema: T,
    options: RequestInit = {},
): Promise<HeadscaleResponse<z.output<T>>> {
    const baseUrl = process.env.HEADSCALE_SERVER_URL;

    if (!baseUrl) {
        throw new Error(
            "HEADSCALE_SERVER_URL is not configured.",
        );
    }

    if (
        !path.startsWith("/") ||
        path.startsWith("//")
    ) {
        throw new Error("Invalid Headscale API path.");
    }

    const prefix =
        HEADSCALE_API_PREFIXES[credentials.apiGeneration];

    const base = new URL(baseUrl);
    const url = new URL(`${prefix}${path}`, base);

    if (
        url.origin !== base.origin ||
        !url.pathname.startsWith(`${prefix}/`)
    ) {
        throw new Error("Invalid Headscale API URL.");
    }

    const headers = new Headers(options.headers);

    headers.set(
        "Authorization",
        `Bearer ${credentials.apiKey}`,
    );

    headers.set(
        "Accept",
        "application/json, application/problem+json",
    );

    const response = await fetch(url, {
        ...options,
        headers,
        cache: "no-store",
        redirect: "error",
        signal:
            options.signal ??
            AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
        throw await parseApiError(
            response,
            credentials.apiGeneration,
        );
    }

    const payload: unknown =
        response.status === 204
            ? undefined
            : await response.json();

    return {
        data: schema.parse(payload),
        headers: response.headers,
        status: response.status,
    };
}

export async function headscaleTransport<
    T extends z.ZodType,
>(
    credentials: HeadscaleTransportCredentials,
    path: string,
    schema: T,
    options: RequestInit = {},
): Promise<z.output<T>> {
    const response =
        await headscaleTransportWithMetadata(
            credentials,
            path,
            schema,
            options,
        );

    return response.data;
}