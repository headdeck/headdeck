import LoginForm from "@/components/auth/login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({
                                            searchParams,
                                        }: PageProps<"/login">) {
    const path = (process.env.BASE_PATH ?? "")
        .trim()
        .replace(/^\/+|\/+$/g, "");

    const basePath = path ? `/${path}` : "";

    const {authId} = await searchParams;

    const redirectTo =
        typeof authId === "string" &&
        /^hskey-authreq-[A-Za-z0-9_-]+$/.test(authId)
            ? `${basePath}/register/${authId}`
            : `${basePath}/`;

    return <LoginForm redirectTo={redirectTo}/>;
}