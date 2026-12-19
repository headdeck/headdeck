import {listUsers} from "@/lib/api/users";
import {listManagedNodes} from "@/lib/api/nodes";
import UsersPage from "@/components/users/users-page";

export const dynamic = "force-dynamic";

export default async function Page() {
    const [{users}, {nodes}] = await Promise.all([
        listUsers(),
        listManagedNodes(),
    ]);

    return <UsersPage users={users} nodes={nodes}/>;
}