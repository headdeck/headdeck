import type {Node as LegacyNode,} from "../schemas/node.schema.js";
import type {Node as NativeNode,} from "../schemas/v2/node.schema.js";
import type {ManagedNode,} from "@/models/node.model";

function normalizeRegisterMethod(method: string): string {
    switch (method) {
        case "REGISTER_METHOD_AUTH_KEY":
            return "authKey";

        case "REGISTER_METHOD_CLI":
            return "cli";

        case "REGISTER_METHOD_OIDC":
            return "oidc";

        case "REGISTER_METHOD_UNSPECIFIED":
            return "";

        default:
            return method;
    }
}

export function normalizeLegacyNode(
    node: LegacyNode,
    now: number = Date.now(),
): ManagedNode {
    return {
        apiGeneration: "legacy",

        id: node.id,
        name: node.givenName || node.name,
        hostname: node.name,
        fqdn: null,

        user: node.user
            ? {
                id: node.user.id,
                name: node.user.name,
                loginName:
                    node.user.email ||
                    node.user.name ||
                    node.user.providerId,
                displayName: node.user.displayName,
                email: node.user.email,
            }
            : null,

        tags: node.tags,

        addresses: node.ipAddresses,

        connectedToControl: node.online,

        lastSeen: node.lastSeen,
        expiry: node.expiry,
        expired:
            node.expiry !== null &&
            !node.expiry.startsWith("0001-01-01T00:00:00") &&
            Date.parse(node.expiry) <= now,

        created: node.createdAt,

        clientVersion: null,
        updateAvailable: null,
        os: null,

        enabledRoutes: node.approvedRoutes,
        advertisedRoutes: node.availableRoutes,
        servingRoutes: null,

        ephemeral: null,
        approved: null,

        registerMethod: normalizeRegisterMethod(
            node.registerMethod,
        ),

        authKeyId: node.preAuthKey?.id ?? null,
        createdBy: null,

        machineKey: node.machineKey,
        nodeKey: node.nodeKey,
        discoKey: node.discoKey,

        attributes: null,
        revision: null,
        problems: null,
    };
}

export function normalizeNativeNode(
    node: NativeNode,
): ManagedNode {
    return {
        apiGeneration: "native",

        id: node.id,
        name: node.name,
        hostname: node.hostname,
        fqdn: node.fqdn,

        user: node.owner.user,
        tags: node.owner.tags,

        addresses: node.addresses,

        connectedToControl: node.connectedToControl,

        lastSeen: node.lastSeen,
        expiry: node.expiry,
        expired: node.expired,
        created: node.created,

        clientVersion: node.clientVersion,
        updateAvailable: node.updateAvailable,
        os: node.os,

        enabledRoutes: node.enabledRoutes,
        advertisedRoutes: node.advertisedRoutes,
        servingRoutes: node.servingRoutes,

        ephemeral: node.ephemeral,
        approved: node.approved,

        registerMethod: node.registerMethod,

        authKeyId: node.authKeyId,
        createdBy: node.createdBy,

        machineKey: node.machineKey,
        nodeKey: node.nodeKey,
        discoKey: node.discoKey,

        attributes: node.attributes,
        revision: node.revision,
        problems: node.problems,
    };
}