import {redirect} from "next/navigation";

import {publicErrorMessage} from "@/lib/api/public-error";

import {auth} from "@/auth";
import SettingsPage from "@/components/settings/settings-page";
import {getHeadscaleVersion, type HeadscaleVersionInfo} from "@/lib/api/headscale-version";

export const dynamic = "force-dynamic";

export default async function Page() {
    const session = await auth();

    if (!session) {
        redirect("/login");
    }

    let server: HeadscaleVersionInfo | null = null;
    let discoveryError: string | null = null;

    try {
        server = await getHeadscaleVersion();
    } catch (error) {
        discoveryError = publicErrorMessage(error, "Unable to discover Headscale version.");
    }

    return (
        <SettingsPage
            serverUrl={process.env.HEADSCALE_URL?.trim() || null}
            server={server}
            discoveryError={discoveryError}
        />
    );
}