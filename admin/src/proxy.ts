import {NextResponse} from "next/server";
import {auth} from "@/auth";

export const proxy = auth((request) => {
    const {pathname} = request.nextUrl;
    const authenticated = Boolean(request.auth);

    const path = (process.env.BASE_PATH ?? "")
        .trim()
        .replace(/^\/+|\/+$/g, "");

    const basePath = path ? `/${path}` : "";

    if (pathname === "/login") {
        if (authenticated) {
            const authId = request.nextUrl.searchParams.get("authId");

            const destination = authId &&
            /^hskey-authreq-[A-Za-z0-9_-]+$/.test(authId)
                ? `${basePath}/register/${authId}`
                : `${basePath}/`;

            return NextResponse.redirect(
                new URL(destination, request.url),
            );
        }

        return NextResponse.next();
    }

    if (!authenticated) {
        const loginUrl = new URL(
            `${basePath}/login`,
            request.url,
        );

        const registration = pathname.match(
            /^\/register\/(hskey-authreq-[A-Za-z0-9_-]+)\/?$/,
        );

        if (registration) {
            loginUrl.searchParams.set("authId", registration[1]);
        }

        return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
});

export const config = {
    matcher: [
        "/",
        "/nodes/:path*",
        "/users/:path*",
        "/pre-auth-keys/:path*",
        "/preauth-keys/:path*",
        "/access-policies/:path*",
        "/api-keys/:path*",
        "/settings/:path*",
        "/register/:path*",
        "/login",
    ],
};