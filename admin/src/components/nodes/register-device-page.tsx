"use client";

import {type SubmitEvent, useState} from "react";
import {CheckCircle2, Loader2, Network} from "lucide-react";
import {useRouter} from "next/navigation";

import {UserSchema} from "@headdeck/shared";

import {registerNodeAction} from "@/app/(dashboard)/nodes/actions";

import {Button} from "@/components/ui/button";
import {Card, CardContent, CardDescription, CardHeader, CardTitle,} from "@/components/ui/card";
import {Label} from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

type Props = {
    authId: string;
    users: UserSchema.User[];
    basePath: string;
};

export default function RegisterDevicePage({
                                               authId,
                                               users,
                                               basePath,
                                           }: Props) {
    const router = useRouter();

    const [user, setUser] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    async function handleRegister(event: SubmitEvent) {
        event.preventDefault();

        if (loading || success) return;

        const selectedUser = users.find((item) => item.id === user);

        if (!selectedUser) {
            setError("Select a valid Headscale user.");
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const result = await registerNodeAction({
                user: selectedUser.name,
                authId,
            });

            if (!result.success) {
                setError(result.error);
                return;
            }

            setSuccess(true);
        } catch {
            setError("Unable to register device. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex flex-1 items-center justify-center py-8">
            <Card className="w-full max-w-lg">
                <CardHeader>
                    <div
                        className="mb-3 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        <Network className="size-6"/>
                    </div>

                    <CardTitle className="text-xl">
                        Register Device
                    </CardTitle>

                    <CardDescription>
                        Authorize a device to join your Headscale network.
                    </CardDescription>
                </CardHeader>

                <CardContent>
                    {success ? (
                        <div className="space-y-6">
                            <div
                                role="status"
                                className="flex flex-col items-center gap-3 rounded-lg border p-6 text-center"
                            >
                                <CheckCircle2 className="size-10 text-green-600"/>

                                <h2 className="font-semibold">
                                    Device registered successfully
                                </h2>

                                <p className="text-sm text-muted-foreground">
                                    Your device has been authorized.
                                    You can now return to the Tailscale client.
                                </p>
                            </div>

                            <Button
                                className="w-full"
                                onClick={() => router.replace(`${basePath}/nodes`)}
                            >
                                View Nodes
                            </Button>
                        </div>
                    ) : (
                        <form
                            onSubmit={handleRegister}
                            className="space-y-6"
                        >
                            <div className="space-y-2">
                                <Label>Authentication ID</Label>

                                <div className="rounded-md border bg-muted/40 p-3">
                                    <code className="break-all font-mono text-xs">
                                        {authId}
                                    </code>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="registration-user">
                                    Assign to User
                                </Label>

                                <Select
                                    value={user}
                                    onValueChange={(value) => {
                                        if(!value) return;
                                        setUser(value);
                                        setError(null);
                                    }}
                                    disabled={loading || users.length === 0}
                                >
                                    <SelectTrigger
                                        id="registration-user"
                                        className="w-full"
                                    >
                                        <SelectValue placeholder="Select a user">
                                            {user ? users.find((item) => item.id === user)?.name : ""}
                                        </SelectValue>
                                    </SelectTrigger>

                                    <SelectContent>
                                        {users.map((item) => (
                                            <SelectItem
                                                key={item.id}
                                                value={item.id}
                                            >
                                                {item.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                <p className="text-xs text-muted-foreground">
                                    The device will be registered under
                                    the selected Headscale user.
                                </p>
                            </div>

                            {users.length === 0 && (
                                <p className="text-sm text-muted-foreground">
                                    Create a Headscale user before registering
                                    a device.
                                </p>
                            )}

                            {error && (
                                <div
                                    role="alert"
                                    className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                                >
                                    {error}
                                </div>
                            )}

                            <div className="flex justify-end gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={loading}
                                    onClick={() => router.replace(`${basePath}/nodes`)}
                                >
                                    Cancel
                                </Button>

                                <Button
                                    type="submit"
                                    disabled={loading || !user}
                                >
                                    {loading && (
                                        <Loader2 className="size-4 animate-spin"/>
                                    )}

                                    Register Device
                                </Button>
                            </div>
                        </form>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}