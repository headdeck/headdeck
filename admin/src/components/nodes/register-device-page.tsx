"use client";

import {useRef, useState, type SubmitEvent} from "react";
import {CheckCircle2, Loader2, Network} from "lucide-react";
import {useRouter} from "next/navigation";
import type {ManagedAuthRequest} from "@/lib/api/registration";
import type {UserSchema} from "@headdeck/shared";
import {answerAuthRequestAction} from "@/app/(dashboard)/register/[authId]/actions";
import {Button} from "@/components/ui/button";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {Label} from "@/components/ui/label";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";

type Props = {request: ManagedAuthRequest | null; users: UserSchema.User[]; basePath: string};

export default function RegisterDevicePage({request, users, basePath}: Props) {
    const router = useRouter();
    const [user, setUser] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [blocked, setBlocked] = useState(false);
    const [success, setSuccess] = useState<string | null>(null);
    const busy = useRef(false);
    const registration = request?.kind === "registration";
    const ssh = request?.apiGeneration === "native" && request.kind === "sshCheck";
    async function answer(action: "register" | "approve" | "reject") {
        if (!request || busy.current || blocked || success) return;
        if (action === "register" && (!registration || !users.some(item => item.id === user))) return;
        if (action !== "register" && (request.apiGeneration !== "native" || (!registration && !ssh))) return;
        if (action === "reject" && !window.confirm("Reject this authentication request?")) return;
        busy.current = true;
        setLoading(true);
        setError(null);
        try {
            const result = await answerAuthRequestAction(action === "register" ? {action, id: request.id, apiGeneration: request.apiGeneration, userId: user} : {action, id: request.id, apiGeneration: "native"});
            if (!result.success) { setError(result.error); setBlocked(true); return; }
            setSuccess(action === "register" ? (result.approved === false ? "Device registered; device approval is still required." : "Device registered successfully.") : action === "approve" ? "SSH authentication approved." : "Authentication request rejected.");
        } catch { setError("Unable to confirm the result. Check the request or device status before trying again."); setBlocked(true); }
        finally { busy.current = false; setLoading(false); }
    }
    function submit(event: SubmitEvent) { event.preventDefault(); void answer(registration ? "register" : "approve"); }
    return <div className="flex flex-1 items-center justify-center py-8">
        <Card className="w-full max-w-lg">
            <CardHeader><div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Network className="size-6"/></div>
                <CardTitle className="text-xl">{registration ? "Register Device" : ssh ? "SSH Authentication" : "Authentication Request"}</CardTitle>
                <CardDescription>{registration ? "Authorize a device to join your Headscale network." : "Review the authentication request."}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {success ? <div role="status" className="flex flex-col items-center gap-3 rounded-lg border p-6 text-center"><CheckCircle2 className="size-10 text-green-600"/><h2 className="font-semibold">{success}</h2><p className="text-sm text-muted-foreground">You can return to your client.</p></div> : !request ? <p role="status">This request has expired, already been answered, or does not exist.</p> : !registration && !ssh ? <p role="status">Unsupported authentication request type.</p> : <form onSubmit={submit} className="space-y-6">
                    {registration && request.hostname && <div><Label>Hostname</Label><p className="break-all text-sm">{request.hostname}</p></div>}
                    {ssh && <div className="space-y-3"><div><Label>Source</Label><p>{request.source?.name ?? "Unknown"} {request.source?.id && `(ID: ${request.source.id})`}</p></div><div><Label>Destination</Label><p>{request.destination?.name ?? "Unknown"} {request.destination?.id && `(ID: ${request.destination.id})`}</p></div></div>}
                    {registration && <div className="space-y-2"><Label htmlFor="registration-user">Assign to User</Label><Select value={user} onValueChange={value => {if (value) setUser(value);}} disabled={loading || blocked || !users.length}><SelectTrigger id="registration-user" className="w-full"><SelectValue placeholder="Select a user">{users.find(item => item.id === user)?.name ?? ""}</SelectValue></SelectTrigger><SelectContent>{users.map(item => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select>{!users.length && <p className="text-sm text-muted-foreground">Create a Headscale user before registering a device.</p>}</div>}
                    {error && <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
                    <div className="flex flex-wrap justify-end gap-2">
                        {request.apiGeneration === "native" && <Button type="button" variant="destructive" disabled={loading || blocked} onClick={() => void answer("reject")}>Reject</Button>}
                        <Button type="submit" disabled={loading || blocked || (registration && !user) || (ssh && (!request.source || !request.destination))}>{loading && <Loader2 className="size-4 animate-spin"/>}{registration ? "Register Device" : "Approve SSH"}</Button>
                    </div>
                </form>}
                <Button variant="outline" className="w-full" disabled={loading} onClick={() => router.replace(`${basePath}/nodes`)}>{success ? "View Nodes" : "Back to Nodes"}</Button>
            </CardContent>
        </Card>
    </div>;
}
