import "server-only";

import {NodeModel, normalizeLegacyNode, normalizeNativeNode, V2, VersionSchema} from "@headdeck/shared";
import {getHeadscaleApiGeneration} from "@/lib/api/headscale-version";
import {HeadscaleApiError} from "@/lib/api/headscale-transport";
import {registerNode as registerLegacyNode} from "@/lib/api/nodes";

import * as NativeAuthRequests from "@/lib/api/v2/auth-requests";

export class AuthRequestUnavailableError extends Error {
    constructor() {
        super(
            "This authentication request has expired, " +
            "already been answered, or does not exist.",
        );

        this.name = "AuthRequestUnavailableError";
    }
}

export type ManagedAuthRequest =
    | {
    apiGeneration: "legacy";
    id: string;
    kind: "registration";
    hostname: null;
    source: null;
    destination: null;
}
    | (
    V2.AuthRequestSchema.AuthRequest & {
    apiGeneration: "native";
}
    );

export type RegistrationUser = {
    id: string;
    name: string;
};

function handleAuthRequestError(error: unknown): never {
    if (
        error instanceof HeadscaleApiError &&
        error.status === 404
    ) {
        throw new AuthRequestUnavailableError();
    }

    throw error;
}

async function assertApiGeneration(
    expected: VersionSchema.ApiGeneration,
): Promise<void> {
    const generation =
        await getHeadscaleApiGeneration();

    if (generation !== expected) {
        throw new Error(
            "The Headscale API version has changed. " +
            "Refresh the page before continuing.",
        );
    }
}

async function requireNativeAuthRequest(
    id: string,
    expectedKind?: string,
): Promise<V2.AuthRequestSchema.AuthRequest> {
    try {
        const request =
            await NativeAuthRequests.getAuthRequest(id);

        if (
            expectedKind &&
            request.kind !== expectedKind
        ) {
            throw new Error(
                "This action is not supported for " +
                "the current authentication request.",
            );
        }

        return request;
    } catch (error) {
        handleAuthRequestError(error);
    }
}

export async function getManagedAuthRequest(
    id: string,
): Promise<ManagedAuthRequest> {
    const generation =
        await getHeadscaleApiGeneration();

    if (generation === "legacy") {
        return {
            apiGeneration: "legacy",
            id,
            kind: "registration",
            hostname: null,
            source: null,
            destination: null,
        };
    }

    const request =
        await requireNativeAuthRequest(id);

    return {
        ...request,
        apiGeneration: "native",
    };
}

export async function registerManagedAuthRequest(
    id: string,
    user: RegistrationUser,
    apiGeneration: VersionSchema.ApiGeneration,
): Promise<NodeModel.ManagedNode> {
    await assertApiGeneration(apiGeneration);

    if (apiGeneration === "legacy") {
        const result = await registerLegacyNode({
            authId: id,
            user: user.name,
        });

        return normalizeLegacyNode(result.node);
    }

    await requireNativeAuthRequest(
        id,
        "registration",
    );

    try {
        const result =
            await NativeAuthRequests.registerAuthRequest(
                id,
                {
                    userId: user.id,
                },
            );

        return normalizeNativeNode(result);
    } catch (error) {
        handleAuthRequestError(error);
    }
}

export async function approveManagedAuthRequest(
    id: string,
): Promise<void> {
    await assertApiGeneration("native");

    await requireNativeAuthRequest(
        id,
        "sshCheck",
    );

    try {
        await NativeAuthRequests.approveAuthRequest(id);
    } catch (error) {
        handleAuthRequestError(error);
    }
}

export async function rejectManagedAuthRequest(
    id: string,
): Promise<void> {
    await assertApiGeneration("native");

    const request =
        await requireNativeAuthRequest(id);

    if (
        request.kind !== "registration" &&
        request.kind !== "sshCheck"
    ) {
        throw new Error(
            "Unsupported authentication request type.",
        );
    }

    try {
        await NativeAuthRequests.rejectAuthRequest(id);
    } catch (error) {
        handleAuthRequestError(error);
    }
}