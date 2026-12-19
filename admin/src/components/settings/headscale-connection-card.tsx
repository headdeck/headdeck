"use client";

import {type ReactNode, useState} from "react";
import {Server, TriangleAlert, Wifi} from "lucide-react";

import {HEADSCALE_API_PREFIXES} from "@headdeck/shared";
import {testHeadscaleConnectionAction} from "@/app/(dashboard)/settings/actions";
import {type HeadscaleVersionInfo} from "@/lib/api/headscale-version";

import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {Separator} from "@/components/ui/separator";

type ConnectionStatus =
    | "untested"
    | "connected"
    | "failed";

function InformationRow({
                            label,
                            children,
                        }: {
    label: string;
    children: ReactNode;
}) {
    return (
        <div className="flex items-start justify-between gap-3">
            <span className="shrink-0 text-sm text-muted-foreground">
                {label}
            </span>

            <div className="min-w-0 break-all text-right text-sm">
                {children}
            </div>
        </div>
    );
}

function formatBuildTime(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toISOString()
        .replace("T", " ")
        .replace(/\.\d{3}Z$/, " UTC");
}

function isPreRelease(version: string): boolean {
    return version.split("+")[0].includes("-");
}

export default function HeadscaleConnectionCard({
                                                    serverUrl,
                                                    server,
                                                    discoveryError,
                                                }: {
    serverUrl: string | null;
    server: HeadscaleVersionInfo | null;
    discoveryError: string | null;
}) {
    const [serverInfo, setServerInfo] =
        useState<HeadscaleVersionInfo | null>(server);

    const [status, setStatus] =
        useState<ConnectionStatus>("untested");

    const [testing, setTesting] = useState(false);

    const [error, setError] =
        useState<string | null>(discoveryError);

    const preRelease = serverInfo
        ? isPreRelease(serverInfo.version.version)
        : false;

    async function handleTestConnection() {
        if (testing || !serverUrl) {
            return;
        }

        setTesting(true);
        setError(null);
        setStatus("untested");

        try {
            const result =
                await testHeadscaleConnectionAction();

            if (result.success) {
                setServerInfo(result.server);
                setStatus("connected");
            } else {
                setServerInfo(null);
                setStatus("failed");
                setError(result.error);
            }
        } catch {
            setServerInfo(null);
            setStatus("failed");
            setError(
                "Unable to complete the connection test.",
            );
        } finally {
            setTesting(false);
        }
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <Server className="size-4 text-muted-foreground"/>
                    <CardTitle>Headscale Connection</CardTitle>
                </div>

                <CardDescription>
                    Information about your connected Headscale server.
                </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
                <InformationRow label="Connection">
                    <Badge variant="outline">
                        {testing
                            ? "Testing..."
                            : status === "connected"
                                ? "Connected"
                                : status === "failed"
                                    ? "Connection failed"
                                    : "Not tested"}
                    </Badge>
                </InformationRow>

                <Separator/>

                <InformationRow label="Server URL">
                    {serverUrl ?? "Not configured"}
                </InformationRow>

                <InformationRow label="Authentication">
                    API Key
                </InformationRow>

                <Separator/>

                {serverInfo ? (
                    <>
                        <InformationRow label="Headscale version">
                            <span className="font-medium">
                                {serverInfo.version.version}
                            </span>
                        </InformationRow>

                        <InformationRow label="API generation">
                            {serverInfo.apiGeneration === "native"
                                ? "Native"
                                : "Legacy"}
                        </InformationRow>

                        <InformationRow label="API prefix">
                            <code className="text-xs">
                                {HEADSCALE_API_PREFIXES[
                                    serverInfo.apiGeneration
                                    ]}
                            </code>
                        </InformationRow>

                        <Separator/>

                        <InformationRow label="Git commit">
                            <code
                                className="text-xs"
                                title={serverInfo.version.commit}
                            >
                                {serverInfo.version.commit.slice(0, 12)}
                            </code>
                        </InformationRow>

                        <InformationRow label="Build timestamp">
                            {formatBuildTime(
                                serverInfo.version.buildTime,
                            )}
                        </InformationRow>

                        <InformationRow label="Go version">
                            {serverInfo.version.go.version}
                        </InformationRow>

                        <InformationRow label="Platform">
                            {serverInfo.version.go.os}
                            {" / "}
                            {serverInfo.version.go.arch}
                        </InformationRow>

                        <InformationRow label="Build state">
                            {serverInfo.version.dirty
                                ? "Modified"
                                : "Clean"}
                        </InformationRow>

                        {preRelease && (
                            <div
                                role="status"
                                className="flex items-start gap-3 rounded-lg border p-3"
                            >
                                <TriangleAlert
                                    className="mt-0.5 size-4 shrink-0 text-amber-500"
                                />

                                <div className="space-y-1">
                                    <p className="text-sm font-medium">
                                        Pre-release Headscale version
                                    </p>

                                    <p className="text-xs text-muted-foreground">
                                        This server is running a pre-release
                                        version of Headscale. API behaviour
                                        may change before the stable release.
                                    </p>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        Server version information is unavailable.
                    </p>
                )}

                <Separator/>

                <div className="pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={testing || !serverUrl}
                        onClick={handleTestConnection}
                    >
                        <Wifi className="size-4"/>
                        {testing
                            ? "Testing..."
                            : "Test Connection"}
                    </Button>
                </div>

                {error && (
                    <p
                        role="alert"
                        className="break-words text-xs text-destructive"
                    >
                        {error}
                    </p>
                )}

                <p className="text-xs text-muted-foreground">
                    The Headscale server is configured by the administrator
                    through the HEADSCALE_URL environment variable.
                </p>
            </CardContent>
        </Card>
    );
}