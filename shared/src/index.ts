export * as AuthSchema from "./schemas/auth.schema.js";
export * as ApiSchema from "./schemas/api.schema.js";
export * as UserSchema from "./schemas/user.schema.js";
export * as NodeSchema from "./schemas/node.schema.js";
export * as PolicySchema from "./schemas/policy.schema.js";
export * as PreAuthKeySchema from "./schemas/pre-auth-key.schema.js";
export * as RouteSchema from "./schemas/route.schema.js";
export * as ApiKeySchema from "./schemas/api-key.schema.js";

export * as VersionSchema from "./schemas/version.schema.js";
export * as V2 from "./schemas/v2/index.js";

export * as NodeModel from "./models/node.model.js";
export * as ApiKeyModel from "./models/api-key.model.js";
export * as AuthKeyModel from "./models/auth-key.model.js";
export * as PolicyModel from "./models/policy.model.js";

export {
    detectApiGeneration,
    HEADSCALE_API_PREFIXES,
} from "./lib/api-version.js";

export {
    normalizeLegacyNode,
    normalizeNativeNode,
} from "./lib/node-normalizer.js";

export {
    normalizeLegacyApiKey,
    normalizeNativeApiKey,
} from "./lib/api-key-normalizer.js";

export {
    normalizeLegacyAuthKey,
    normalizeNativeAuthKey,
} from "./lib/auth-key-normalizer.js";

export {
    parsePolicyDocument,
    getAvailablePolicyTags,
} from "./lib/policy.js";

export {
    updatePolicyMapEntry,
    updatePolicyAcl,
} from "./lib/policy-editor.js";

export {
    validateAclRule,
    validateAclPortSpec,
    splitAclDestination,
    isAclIcmpProtocol,
} from "./lib/policy-acl-validation.js";

export type {
    AclValidationIssue,
    AclValidationResult,
} from "./lib/policy-acl-validation.js";

export {
    formatPolicyDocument,
} from "./lib/policy-format.js";