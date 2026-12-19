import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {V2} from "@headdeck/shared";
import {listUsers} from "@/lib/api/users";
import {getHeadscaleApiGeneration} from "@/lib/api/headscale-version";
import {getManagedAuthRequest, AuthRequestUnavailableError, type ManagedAuthRequest} from "@/lib/api/registration";
import RegisterDevicePage from "@/components/nodes/register-device-page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {title: "Authentication Request | HeadDeck", referrer: "no-referrer", robots: {index: false, follow: false}};

export default async function Page({params}: PageProps<"/register/[authId]">) {
    const {authId} = await params;
    if (!/^hskey-authreq-[A-Za-z0-9_-]+$/.test(authId)) notFound();
    const generation = await getHeadscaleApiGeneration();
    if (generation === "native" && !V2.AuthRequestSchema.AuthRequestIdSchema.safeParse(authId).success) notFound();
    let request: ManagedAuthRequest | null = null;
    try { request = await getManagedAuthRequest(authId); }
    catch (error) { if (!(error instanceof AuthRequestUnavailableError)) throw error; }
    const users = request?.kind === "registration" ? (await listUsers()).users : [];
    const path = (process.env.BASE_PATH ?? "").trim().replace(/^\/+|\/+$/g, "");
    return <RegisterDevicePage request={request} users={users} basePath={path ? `/${path}` : ""}/>;
}
