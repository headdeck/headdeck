import "server-only";

export type HeadscalePage<T> = {
    items: T[];
    nextPageToken?: string;
};

export async function collectHeadscalePages<T>(
    fetchPage: (
        pageToken?: string,
    ) => Promise<HeadscalePage<T>>,
): Promise<T[]> {
    const items: T[] = [];
    const seenTokens = new Set<string>();

    let pageToken: string | undefined;

    do {
        const page = await fetchPage(pageToken);

        items.push(...page.items);

        pageToken = page.nextPageToken;

        if (pageToken) {
            if (seenTokens.has(pageToken)) {
                throw new Error(
                    "Headscale returned a repeated pagination token",
                );
            }

            seenTokens.add(pageToken);
        }
    } while (pageToken);

    return items;
}