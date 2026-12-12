import type {Metadata} from "next";
import {notFound} from "next/navigation";

import {listUsers} from "@/lib/api/users";
import RegisterDevicePage from "@/components/nodes/register-device-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "Register Device | HeadDeck",
    referrer: "no-referrer",
    robots: {
        index: false,
        follow: false,
    },
};

export default async function Page({
                                       params,
                                   }: PageProps<"/register/[authId]">) {
    const {authId} = await params;

    if (!/^hskey-authreq-[A-Za-z0-9_-]+$/.test(authId)) {
        notFound();
    }

    const {users} = await listUsers();

    const path = (process.env.BASE_PATH ?? "")
        .trim()
        .replace(/^\/+|\/+$/g, "");

    const basePath = path ? `/${path}` : "";

    return (
        <RegisterDevicePage
            authId={authId}
            users={users}
            basePath={basePath}
        />
    );
}