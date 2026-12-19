import "server-only";

import {z} from "zod";

import {getHeadscaleApiKey} from "@/lib/credential-helper";
import {headscaleTransport} from "@/lib/api/headscale-transport";
import {
    getHeadscaleVersion,
    type HeadscaleVersionInfo,
    invalidateHeadscaleVersionCache,
} from "@/lib/api/headscale-version";

const ConnectionResponseSchema = z.object({
    users: z.array(z.unknown()),
});

export async function validateHeadscaleCredentials(
    apiKey: string,
): Promise<void> {
    const {apiGeneration} =
        await getHeadscaleVersion();

    const path = apiGeneration === "native"
        ? "/users?pageSize=1"
        : "/user";

    await headscaleTransport(
        {
            apiKey,
            apiGeneration,
        },
        path,
        ConnectionResponseSchema,
        {
            method: "GET",
        },
    );
}

export async function testHeadscaleConnection(): Promise<
    HeadscaleVersionInfo
> {
    const apiKey = await getHeadscaleApiKey();

    invalidateHeadscaleVersionCache();

    await validateHeadscaleCredentials(apiKey);

    return getHeadscaleVersion();
}