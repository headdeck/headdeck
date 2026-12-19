"use server";

import {testHeadscaleConnection} from "@/lib/api/connection";
import {type HeadscaleVersionInfo} from "@/lib/api/headscale-version";

export type ConnectionTestResult =
    | {
    success: true;
    server: HeadscaleVersionInfo;
}
    | {
    success: false;
    error: string;
};

export async function testHeadscaleConnectionAction(): Promise<ConnectionTestResult> {
    try {
        const server = await testHeadscaleConnection();

        return {
            success: true,
            server,
        };
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error
                ? error.message
                : "Unable to connect to Headscale",
        };
    }
}