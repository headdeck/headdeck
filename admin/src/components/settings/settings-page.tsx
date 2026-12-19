import HeadscaleConnectionCard from "@/components/settings/headscale-connection-card";
import SessionCard from "@/components/settings/session-card";
import AppearanceCard from "@/components/settings/appearance-card";
import AboutCard from "@/components/settings/about-card";
import {type HeadscaleVersionInfo} from "@/lib/api/headscale-version";

export default function SettingsPage({
                                         serverUrl,
                                         server,
                                         discoveryError,
                                     }: {
    serverUrl: string | null;
    server: HeadscaleVersionInfo | null;
    discoveryError: string | null;
}) {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight">
                    Settings
                </h1>
                <p className="text-sm text-muted-foreground">
                    Manage your HeadDeck connection, session, and preferences.
                </p>
            </div>

            <div className="grid items-start gap-6 xl:grid-cols-2">
                <HeadscaleConnectionCard
                    serverUrl={serverUrl}
                    server={server}
                    discoveryError={discoveryError}
                />

                <div className="space-y-6">
                    <SessionCard/>
                    <AppearanceCard/>
                    <AboutCard/>
                </div>
            </div>
        </div>
    );
}