import "server-only";

import {z} from "zod";
import {UserSchema, V2} from "@headdeck/shared";

import {HeadscaleApiError, headscaleRequest,} from "@/lib/api/headscale-client";

import {getHeadscaleApiGeneration} from "@/lib/api/headscale-version";
import * as NativeUsers from "@/lib/api/v2/users";

export type ManagedUser = UserSchema.User & {
    loginName?: string;
    nodeCount?: number;
    nodes?: V2.UserSchema.NodeReference[];
};

function normalizeNativeUser(
    user: V2.UserSchema.User,
): ManagedUser {
    return {
        id: user.id,
        name: user.name,
        createdAt: user.created,
        displayName: user.displayName,
        email: user.email,
        providerId: user.providerId,
        provider: user.provider,
        profilePicUrl: user.profilePicUrl,
        loginName: user.loginName,
        nodeCount: user.nodeCount,
        nodes: user.nodes,
    };
}

export async function listUsers(): Promise<{
    users: ManagedUser[];
}> {
    const apiGeneration = await getHeadscaleApiGeneration();

    if (apiGeneration === "native") {
        const {users} = await NativeUsers.listUsers();

        return {
            users: users.map(normalizeNativeUser),
        };
    }

    return headscaleRequest(
        "/user",
        UserSchema.ListUsersResponseSchema,
    );
}

export async function createUser(
    input: UserSchema.CreateUser,
): Promise<{ user: ManagedUser }> {
    const data = UserSchema.CreateUserSchema.parse(input);

    const apiGeneration = await getHeadscaleApiGeneration();

    if (apiGeneration === "native") {
        const user = await NativeUsers.createUser(data);

        return {
            user: normalizeNativeUser(user),
        };
    }

    return headscaleRequest(
        "/user",
        UserSchema.CreateUserResponseSchema,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        },
    );
}

export async function renameUser(
    input: UserSchema.RenameUser,
): Promise<{ user: ManagedUser }> {
    const {id, newName} =
        UserSchema.RenameUserSchema.parse(input);

    const apiGeneration = await getHeadscaleApiGeneration();

    if (apiGeneration === "native") {
        const user = await NativeUsers.updateUser(id, {
            name: newName,
        });

        return {
            user: normalizeNativeUser(user),
        };
    }

    return headscaleRequest(
        `/user/${encodeURIComponent(id)}/rename/${encodeURIComponent(newName)}`,
        UserSchema.RenameUserResponseSchema,
        {
            method: "POST",
        },
    );
}

export async function deleteUser(
    input: UserSchema.DeleteUser,
): Promise<void> {
    const {id} = UserSchema.DeleteUserSchema.parse(input);

    const apiGeneration = await getHeadscaleApiGeneration();

    if (apiGeneration === "native") {
        try {
            await NativeUsers.deleteUser(id);
        } catch (error) {
            if (
                error instanceof HeadscaleApiError &&
                error.code === "user_has_nodes"
            ) {
                throw new Error(
                    "This user still owns registered nodes. Remove or transfer them before deleting the user.",
                );
            }

            throw error;
        }

        return;
    }

    await headscaleRequest(
        `/user/${encodeURIComponent(id)}`,
        z.unknown(),
        {
            method: "DELETE",
        },
    );
}