import OverviewPage from "@/components/dashboard/dashboard-page";
import {listManagedNodes} from "@/lib/api/nodes";
import {listUsers} from "@/lib/api/users";

export const dynamic = "force-dynamic";

export default async function Page() {
    const [{nodes}, {users}] = await Promise.all([
        listManagedNodes(),
        listUsers(),
    ]);

    const path = (process.env.BASE_PATH ?? "")
        .trim()
        .replace(/^\/+|\/+$/g, "");

    const basePath = path ? `/${path}` : "";

    return (
        <OverviewPage
            nodes={nodes}
            users={users}
            basePath={basePath}
        />
    );
}