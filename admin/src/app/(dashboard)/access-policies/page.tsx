import AccessPoliciesPage from "@/components/access-policies/access-policies-page";
import {getManagedPolicy} from "@/lib/api/managed-policy";
import {listUsers} from "@/lib/api/users";

export default async function Page() {
    const [policy, usersResponse] = await Promise.all([
        getManagedPolicy(),
        listUsers(),
    ]);

    return (
        <AccessPoliciesPage
            initialSnapshot={policy}
            users={usersResponse.users}
        />
    );
}