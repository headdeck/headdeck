import "server-only";

import {getAvailablePolicyTags, parsePolicyDocument} from "@headdeck/shared";

import {getManagedPolicy} from "@/lib/api/managed-policy";

export async function listAvailablePolicyTags(): Promise<string[]> {
    const response = await getManagedPolicy();

    const document = parsePolicyDocument(response.policy);

    return getAvailablePolicyTags(document);
}