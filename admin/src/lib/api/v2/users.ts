import "server-only";

import {z} from "zod";
import {V2} from "@headdeck/shared";

import {getHeadscaleApiKey} from "@/lib/credential-helper";
import {headscaleTransport} from "@/lib/api/headscale-transport";
import {collectHeadscalePages} from "@/lib/api/pagination";

export class UserDeletionBlockedError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "UserDeletionBlockedError";
    }
}

const UserIdSchema = z.string().regex(/^\d+$/);
const DeleteExpectationSchema = z.string().regex(/^[0-9a-f]{16}$/);

function userPath(id: string): string {
    return `/users/${
        encodeURIComponent(UserIdSchema.parse(id))
    }`;
}

async function getCredentials() {
    return {
        apiKey: await getHeadscaleApiKey(),
        apiGeneration: "native" as const,
    };
}

export async function listUsers(): Promise<{
    users: V2.UserSchema.User[];
}> {
    const credentials = await getCredentials();

    const users = await collectHeadscalePages<
        V2.UserSchema.User
    >(async (pageToken) => {
        const query = new URLSearchParams({
            pageSize: "1000",
        });

        if (pageToken) {
            query.set("pageToken", pageToken);
        }

        const response = await headscaleTransport(
            credentials,
            `/users?${query.toString()}`,
            V2.UserSchema.ListUsersResponseSchema,
            {
                method: "GET",
            },
        );

        return {
            items: response.users,
            nextPageToken: response.nextPageToken,
        };
    });

    return {users};
}

export async function createUser(
    input: V2.UserSchema.CreateUser,
): Promise<V2.UserSchema.User> {
    const data = V2.UserSchema.CreateUserSchema.parse(input);

    return headscaleTransport(
        await getCredentials(),
        "/users",
        V2.UserSchema.UserSchema,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        },
    );
}

export async function updateUser(
    id: string,
    input: V2.UserSchema.UpdateUser,
): Promise<V2.UserSchema.User> {
    const data = V2.UserSchema.UpdateUserSchema.parse(input);

    return headscaleTransport(
        await getCredentials(),
        userPath(id),
        V2.UserSchema.UserSchema,
        {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        },
    );
}

export async function previewDeleteUser(
    id: string,
): Promise<V2.UserSchema.DeletedUser> {
    const query = new URLSearchParams({
        dryRun: "true",
        withNodes: "false",
    });

    return headscaleTransport(
        await getCredentials(),
        `${userPath(id)}?${query.toString()}`,
        V2.UserSchema.DeletedUserSchema,
        {
            method: "DELETE",
        },
    );
}

export async function deleteUser(
    id: string,
): Promise<V2.UserSchema.DeletedUser> {
    const preview = await previewDeleteUser(id);

    if (preview.nodes.length > 0) {
        throw new UserDeletionBlockedError(
            "Cannot delete a user that still owns nodes.",
        );
    }

    if (preview.apiKeyCount > 0) {
        throw new UserDeletionBlockedError(
            "Cannot delete a user that still owns API keys. " +
            "Associated key records must be removed before deletion.",
        );
    }

    if (preview.authKeyCount > 0) {
        throw new UserDeletionBlockedError(
            "Cannot delete a user that still owns " +
            "pre-authentication keys. Associated key records must be removed first.",
        );
    }

    const query = new URLSearchParams({
        withNodes: "false",
        expect: DeleteExpectationSchema.parse(
            preview.expect,
        ),
    });

    return headscaleTransport(
        await getCredentials(),
        `${userPath(id)}?${query.toString()}`,
        V2.UserSchema.DeletedUserSchema,
        {
            method: "DELETE",
        },
    );
}
