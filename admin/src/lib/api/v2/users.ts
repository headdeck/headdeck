import "server-only";

import {V2} from "@headdeck/shared";

import {getHeadscaleApiKey} from "@/lib/credential-helper";
import {headscaleTransport} from "@/lib/api/headscale-transport";
import {collectHeadscalePages} from "@/lib/api/pagination";

export async function listUsers(): Promise<V2.UserSchema.ListUsersResponse> {
    const apiKey = await getHeadscaleApiKey();

    const users = await collectHeadscalePages(
        async (pageToken) => {
            const params = new URLSearchParams({
                pageSize: "1000",
            });

            if (pageToken) {
                params.set("pageToken", pageToken);
            }

            const page = await headscaleTransport(
                {
                    apiKey,
                    apiGeneration: "native",
                },
                `/users?${params.toString()}`,
                V2.UserSchema.ListUsersResponseSchema,
            );

            return {
                items: page.users,
                nextPageToken: page.nextPageToken,
            };
        },
    );

    return {users};
}

export async function createUser(
    input: V2.UserSchema.CreateUser,
): Promise<V2.UserSchema.User> {
    const apiKey = await getHeadscaleApiKey();

    const data = V2.UserSchema.CreateUserSchema.parse(input);

    return headscaleTransport(
        {
            apiKey,
            apiGeneration: "native",
        },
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
    const apiKey = await getHeadscaleApiKey();

    const data = V2.UserSchema.UpdateUserSchema.parse(input);

    return headscaleTransport(
        {
            apiKey,
            apiGeneration: "native",
        },
        `/users/${encodeURIComponent(id)}`,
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

export async function deleteUser(
    id: string,
): Promise<V2.UserSchema.DeletedUser> {
    const apiKey = await getHeadscaleApiKey();

    return headscaleTransport(
        {
            apiKey,
            apiGeneration: "native",
        },
        `/users/${encodeURIComponent(id)}`,
        V2.UserSchema.DeletedUserSchema,
        {
            method: "DELETE",
        },
    );
}