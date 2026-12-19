import ApiKeysPage from "@/components/api-keys/api-keys-page";
import {listManagedApiKeys} from "@/lib/api/api-keys";
import {
    getCurrentApiKey,
    resolveCurrentManagedApiKey,
} from "@/lib/api/api-key-protection";

export const dynamic = "force-dynamic";

export default async function Page() {
    const apiKeys = await listManagedApiKeys();
    const currentApiKey = await getCurrentApiKey();

    const currentApiKeyId =
        resolveCurrentManagedApiKey(apiKeys, currentApiKey)?.id ?? null;

    return (
        <ApiKeysPage
            apiKeys={apiKeys}
            currentApiKeyId={currentApiKeyId}
        />
    );
}