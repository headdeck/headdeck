import type {ApiKeyModel} from "@headdeck/shared";

export type ApiKey = ApiKeyModel.ManagedApiKey;

export function getStatus(key: ApiKey): string {
    return key.state === "valid" ? "active" : key.state;
}

export function statusLabel(key: ApiKey): string {
    const status = getStatus(key);
    return status.charAt(0).toUpperCase() + status.slice(1);
}

export function formatDate(value: string | null): string {
    if (!value) return "Never";

    if (value.startsWith("0001-01-01T00:00:00")) {
        return "Never";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Unknown";
    }

    return new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
        timeZoneName: "short",
    }).format(date);
}