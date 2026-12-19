import "server-only";

import {PolicyModel, VersionSchema} from "@headdeck/shared";
import {getPolicy as getLegacyPolicy, setPolicy as setLegacyPolicy} from "@/lib/api/policy";
import {getHeadscaleApiGeneration} from "@/lib/api/headscale-version";
import {HeadscaleApiError} from "@/lib/api/headscale-transport";
import * as NativePolicy from "@/lib/api/v2/policy";

export class PolicyConflictError extends Error {
    constructor() {
        super(
            "The policy has changed since it was loaded. " +
            "Reload the policy before publishing.",
        );

        this.name = "PolicyConflictError";
    }
}

export class PolicyReadOnlyError extends Error {
    constructor() {
        super(
            "The current Headscale policy cannot be " +
            "modified through the API.",
        );

        this.name = "PolicyReadOnlyError";
    }
}

function normalizeTimestamp(
    value: string | null | undefined,
): string | null {
    if (
        !value ||
        value.startsWith("0001-01-01T00:00:00")
    ) {
        return null;
    }

    return value;
}

function normalizeNativePolicy(
    snapshot: NativePolicy.PolicySnapshot,
): PolicyModel.ManagedPolicy {
    return PolicyModel.ManagedPolicySchema.parse({
        apiGeneration: "native",

        policy: snapshot.policy.policy,
        updated: snapshot.policy.updated,

        mode: snapshot.policy.mode,
        path: snapshot.policy.path,

        etag: snapshot.etag,
    });
}

async function assertApiGeneration(
    expected: VersionSchema.ApiGeneration,
): Promise<void> {
    const generation =
        await getHeadscaleApiGeneration();

    if (generation !== expected) {
        throw new Error(
            "The Headscale API version has changed. " +
            "Refresh the page before making changes.",
        );
    }
}

export async function getManagedPolicy(): Promise<
    PolicyModel.ManagedPolicy
> {
    const generation =
        await getHeadscaleApiGeneration();

    if (generation === "native") {
        return normalizeNativePolicy(
            await NativePolicy.getPolicy(),
        );
    }

    const result = await getLegacyPolicy();

    return PolicyModel.ManagedPolicySchema.parse({
        apiGeneration: "legacy",

        policy: result.policy,
        updated: normalizeTimestamp(result.updatedAt),

        mode: null,
        path: null,
        etag: null,
    });
}

export async function setManagedPolicy(
    policy: string,
    context: PolicyModel.PolicyMutationContext,
): Promise<PolicyModel.ManagedPolicy> {
    const mutationContext =
        PolicyModel.PolicyMutationContextSchema.parse(
            context,
        );

    await assertApiGeneration(
        mutationContext.apiGeneration,
    );

    if (mutationContext.apiGeneration === "native") {
        try {
            const result = await NativePolicy.setPolicy(
                {policy},
                mutationContext.etag,
            );

            return normalizeNativePolicy(result);
        } catch (error) {
            if (error instanceof HeadscaleApiError) {
                if (
                    error.status === 412 ||
                    error.code === "precondition_failed"
                ) {
                    throw new PolicyConflictError();
                }

                if (error.code === "policy_read_only") {
                    throw new PolicyReadOnlyError();
                }
            }

            throw error;
        }
    }

    const current = await getLegacyPolicy();

    if (
        current.policy !==
        mutationContext.originalPolicy
    ) {
        throw new PolicyConflictError();
    }

    const result = await setLegacyPolicy({policy});

    return PolicyModel.ManagedPolicySchema.parse({
        apiGeneration: "legacy",

        policy: result.policy,
        updated: normalizeTimestamp(result.updatedAt),

        mode: null,
        path: null,
        etag: null,
    });
}

export async function validateManagedPolicy(
    policy: string,
    apiGeneration: VersionSchema.ApiGeneration,
): Promise<void> {
    await assertApiGeneration(apiGeneration);

    if (apiGeneration !== "native") {
        throw new Error(
            "Native policy validation requires " +
            "the native Headscale API.",
        );
    }

    await NativePolicy.validatePolicy({policy});
}