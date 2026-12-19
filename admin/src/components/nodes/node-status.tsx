import {Wifi, WifiOff, X} from "lucide-react";
import {Badge} from "@/components/ui/badge";
import type {NodeModel} from "@headdeck/shared";

type NodeStatusInput = Pick<NodeModel.ManagedNode, "expired" | "connectedToControl">;
export type NodeStatus = "online" | "offline" | "expired";

export function getNodeStatus(
    node: NodeStatusInput,
): NodeStatus {
    if (node.expired) {
        return "expired";
    }

    return node.connectedToControl
        ? "online"
        : "offline";
}

export function getNodeStatusBadge(node: NodeStatusInput) {
    const status = getNodeStatus(node);

    if (status === "expired") {
        return <Badge variant="destructive">
            <X className="size-3"/>
            Expired
        </Badge>;
    }

    return <Badge variant={status === "online" ? "secondary" : "outline"}>
        {status === "online" ? (
            <Wifi className="size-3 text-emerald-500"/>
        ) : (
            <WifiOff className="size-3"/>
        )}
        {status === "online" ? "Online" : "Offline"}
    </Badge>;
}