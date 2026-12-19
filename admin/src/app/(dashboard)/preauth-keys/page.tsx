import PreauthKeysPage from "@/components/preauth-keys/preauth-keys-page";

import {listManagedAuthKeys} from "@/lib/api/pre-auth-keys";
import {getHeadscaleApiGeneration} from "@/lib/api/headscale-version";
import {listUsers} from "@/lib/api/users";
import {listAvailablePolicyTags} from "@/lib/api/policy-tags";

export const dynamic = "force-dynamic";

export default async function Page() {
    const [
        {authKeys},
        {users},
        availableTags,
        apiGeneration,
    ] = await Promise.all([
        listManagedAuthKeys(),
        listUsers(),
        listAvailablePolicyTags(),
        getHeadscaleApiGeneration(),
    ]);

    return (
        <PreauthKeysPage
            keys={authKeys}
            users={users}
            availableTags={availableTags}
            apiGeneration={apiGeneration}
        />
    );
}