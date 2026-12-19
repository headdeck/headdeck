import "server-only";

import {z} from "zod";

import {getHeadscaleApiKey} from "@/lib/credential-helper";
import {headscaleTransport} from "@/lib/api/headscale-transport";

export {HeadscaleApiError} from "@/lib/api/headscale-transport";

export async function headscaleRequest<T extends z.ZodType>(
    path: string,
    schema: T,
    options: RequestInit = {},
): Promise<z.output<T>> {
    const apiKey = await getHeadscaleApiKey();

    return headscaleTransport(
        {
            apiKey,
            apiGeneration: "legacy",
        },
        path,
        schema,
        options,
    );
}