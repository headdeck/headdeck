"use server";

import {PublicError, publicErrorMessage} from "@/lib/api/public-error";

import {revalidatePath} from "next/cache";

import {getHeadscaleApiGeneration} from "@/lib/api/headscale-version";

import {createManagedAuthKey, expireManagedAuthKey, deleteManagedAuthKey, revokeManagedAuthKey, listManagedAuthKeys, type CreateManagedAuthKey, type AuthKeyMutationTarget} from "@/lib/api/pre-auth-keys";

export async function createPreAuthKeyAction(input: CreateManagedAuthKey) {
    try {
        const result = await createManagedAuthKey(input);
        revalidatePath("/preauth-keys");
        return {success: true as const, key: result.key};
    } catch {
        return {success: false as const, error: "Failed to create authentication key. Check configuration and refresh before retrying."};
    }
}

async function mutate(input: AuthKeyMutationTarget, operation: "expire" | "delete" | "revoke") {
    try {
        await ({expire: expireManagedAuthKey, delete: deleteManagedAuthKey, revoke: revokeManagedAuthKey}[operation])(input);
        revalidatePath("/preauth-keys");
        return {success: true as const};
    } catch (error) {
        return {success: false as const, error: publicErrorMessage(error, "Key operation failed. Refresh and check the key status before retrying.")};
    }
}
export async function expirePreAuthKeyAction(input: AuthKeyMutationTarget) { return mutate(input, "expire"); }
export async function deletePreAuthKeyAction(input: AuthKeyMutationTarget) { return mutate(input, "delete"); }
export async function revokePreAuthKeyAction(input: AuthKeyMutationTarget) { return mutate(input, "revoke"); }

export type DeleteExpiredKeysResult =
    | {
    success: true;
    deletedIds: string[];
    failedIds: string[];
}
    | {
    success: false;
    error: string;
    deletedIds: string[];
    failedIds: string[];
};

export async function deleteExpiredPreAuthKeysAction(
    confirmation: string,
): Promise<DeleteExpiredKeysResult> {
    if (confirmation !== "DELETE EXPIRED KEYS") {
        return {
            success: false,
            error: "Invalid confirmation.",
            deletedIds: [],
            failedIds: [],
        };
    }

    let deletedIds: string[] = [];
    let failedIds: string[] = [];

    try {
        if (await getHeadscaleApiGeneration() !== "legacy") throw new PublicError("Bulk deletion is legacy-only.");
        const {authKeys: preAuthKeys} = await listManagedAuthKeys();

        const expiredKeys = preAuthKeys.filter((key) => {
            const expiration = key.expiry ? Date.parse(key.expiry) : NaN;

            return Number.isFinite(expiration)
                && expiration <= Date.now();
        });

        for (const key of expiredKeys) {
            try {
                // Recheck the current record before deleting it.
                const {authKeys: latestKeys} = await listManagedAuthKeys();
                const latest = latestKeys.find(
                    (item) => item.id === key.id,
                );

                if (!latest) continue;

                const expiresAt = latest.expiry ? Date.parse(latest.expiry) : NaN;

                if (
                    !Number.isFinite(expiresAt)
                    || expiresAt > Date.now()
                ) {
                    continue;
                }

                await deleteManagedAuthKey({id: key.id, apiGeneration: "legacy"});
                deletedIds.push(key.id);
            } catch {
                failedIds.push(key.id);
            }
        }

        revalidatePath("/preauth-keys");

        if (failedIds.length > 0) {
            return {
                success: false,
                error: `Deleted ${deletedIds.length} keys. Failed to delete ${failedIds.length} keys.`,
                deletedIds,
                failedIds,
            };
        }

        return {
            success: true,
            deletedIds,
            failedIds,
        };
    } catch (error) {
        if (deletedIds.length > 0) {
            revalidatePath("/preauth-keys");
        }

        return {
            success: false,
            error: publicErrorMessage(error, "Failed to delete expired keys."),
            deletedIds,
            failedIds,
        };
    }
}

// The add-device wizard creates a short-lived, user-owned key on either API.
export async function createDeviceAuthKeyAction(userId: string) {
    if (typeof userId !== "string" || !/^\d+$/.test(userId)) {
        return {success: false as const, error: "Select a valid Headscale user."};
    }

    try {
        const apiGeneration = await getHeadscaleApiGeneration();
        const expiry = new Date(Date.now() + 60 * 60 * 1000).toISOString();

        return await createPreAuthKeyAction(apiGeneration === "native"
            ? {apiGeneration, input: {userId, reusable: false, ephemeral: false, preapproved: false, expiry}}
            : {apiGeneration, input: {user: userId, reusable: false, ephemeral: false, expiration: expiry, aclTags: []}});
    } catch {
        return {success: false as const, error: "Unable to generate a device authentication key."};
    }
}
