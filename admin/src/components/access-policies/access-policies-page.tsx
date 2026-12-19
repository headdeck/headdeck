"use client";

import {useEffect, useMemo, useState, useTransition} from "react";
import {useRouter} from "next/navigation";
import {CheckCircle2, RefreshCw, RotateCcw, Save, TriangleAlert} from "lucide-react";

import {parsePolicyDocument, UserSchema, PolicyModel,} from "@headdeck/shared";

import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {Card, CardContent, CardDescription, CardHeader, CardTitle,} from "@/components/ui/card";

import {validatePolicyAction} from "@/app/(dashboard)/access-policies/actions";

import PolicyOverview from "./policy-overview";
import PolicyDocumentEditor from "./policy-document-editor";
import PolicyPublishDialog from "./policy-publish-dialog";

type User = UserSchema.User;

type Props = {
    initialSnapshot: PolicyModel.ManagedPolicy;
    users: User[];
};

type ValidationResult =
    | { valid: true }
    | { valid: false; error: string };

export default function AccessPoliciesPage({
                                               initialSnapshot,
                                               users,
                                           }: Props) {
    const [snapshot, setSnapshot] = useState(initialSnapshot);
    const livePolicy = snapshot.policy;
    const liveUpdatedAt = snapshot.updated;
    const readOnly = snapshot.apiGeneration === "native" && snapshot.mode !== "database";

    const [draft, setDraft] = useState(initialSnapshot.policy);
    const [publishOpen, setPublishOpen] = useState(false);
    const router = useRouter();
    const [isRefreshing, startRefresh] = useTransition();

    const [isValidating, startValidation] = useTransition();
    const [serverValidation, setServerValidation] = useState<{draft: string; snapshot: PolicyModel.ManagedPolicy; success: boolean; message: string} | null>(null);
    const currentValidation = serverValidation?.draft === draft && serverValidation.snapshot === snapshot ? serverValidation : null;

    function handleValidate() {
        const submittedDraft = draft;
        const submittedSnapshot = snapshot;
        setServerValidation(null);
        startValidation(async () => {
            try {
                const result = await validatePolicyAction({apiGeneration: submittedSnapshot.apiGeneration, draft: submittedDraft});
                setServerValidation({draft: submittedDraft, snapshot: submittedSnapshot, success: result.success, message: result.success ? "Headscale accepted the policy during validation. Nothing was published." : result.error});
            } catch {
                setServerValidation({draft: submittedDraft, snapshot: submittedSnapshot, success: false, message: "Unable to validate policy. Try again."});
            }
        });
    }

    function handleRefresh() {
        if (changed) return;

        startRefresh(() => {
            router.refresh();
        });
    }

    const changed = draft !== livePolicy;

    useEffect(() => {
        if (changed || publishOpen) return;

        setSnapshot(initialSnapshot);
        setDraft(initialSnapshot.policy);
        // Only synchronize when the server supplies a new snapshot.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialSnapshot]);

    const validation = useMemo<ValidationResult>(() => {
        try {
            parsePolicyDocument(draft);

            return {valid: true};
        } catch (error) {
            return {
                valid: false,
                error:
                    error instanceof Error
                        ? error.message
                        : "Invalid policy document",
            };
        }
    }, [draft]);

    function resetDraft() {
        setDraft(livePolicy);
    }

    function handlePublished(
        published: PolicyModel.ManagedPolicy,
    ) {
        setSnapshot(published);
        setDraft(published.policy);
        setPublishOpen(false);
    }

    return (
        <div className="flex min-w-0 flex-col gap-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-semibold tracking-tight">
                        Access Policies
                    </h2>

                    <p className="mt-1 text-sm text-muted-foreground">
                        View and manage Headscale network access policies.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        disabled={isRefreshing || changed}
                        onClick={handleRefresh}
                        title={changed ? "Reset or publish your draft before refreshing" : undefined}
                    >
                        <RefreshCw className={`size-4 ${isRefreshing ? "animate-spin" : ""}`}/>
                        {isRefreshing ? "Refreshing..." : "Refresh"}
                    </Button>

                    <Badge variant="outline">
                        Live Policy
                    </Badge>
                </div>
            </div>

            <PolicyOverview
                valid={validation.valid}
                changed={changed}
                updatedAt={liveUpdatedAt}
            />

            <Card>
                <CardHeader>
                    <CardTitle>Policy Editor</CardTitle>

                    <CardDescription>
                        Edit the current Headscale policy document.
                        Changes remain local until published.
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                    {readOnly && <p className="text-sm text-muted-foreground">This policy is read-only through the API. Drafts can be edited and validated, but cannot be published.</p>}
                    <PolicyDocumentEditor
                        value={draft}
                        onChange={setDraft}
                        users={users}
                    />

                    <div className="flex items-start gap-2 rounded-md border p-3 text-sm">
                        {validation.valid ? (
                            <CheckCircle2
                                className="mt-0.5 size-4 shrink-0 text-emerald-500"
                            />
                        ) : (
                            <TriangleAlert
                                className="mt-0.5 size-4 shrink-0 text-destructive"
                            />
                        )}

                        <div>
                            <p className="font-medium">
                                {validation.valid
                                    ? "Policy document parsed successfully."
                                    : validation.error}
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                                Local validation does not guarantee
                                that Headscale will accept these rules.
                            </p>
                        </div>
                    </div>

                    {currentValidation && (
                        <div role="status" className={`whitespace-pre-wrap rounded-md border p-3 text-sm ${currentValidation.success ? "text-emerald-600" : "text-destructive"}`}>
                            {currentValidation.message}
                        </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                        <Button
                            variant="outline"
                            disabled={!changed}
                            onClick={resetDraft}
                        >
                            <RotateCcw className="size-4"/>
                            Reset Draft
                        </Button>

                        <Button variant="outline" disabled={isValidating || isRefreshing || publishOpen} onClick={handleValidate}>
                            <CheckCircle2 className="size-4"/>
                            {isValidating ? "Validating..." : "Validate Policy"}
                        </Button>
                        <Button
                            disabled={isValidating || readOnly || !changed || !validation.valid}
                            onClick={() => setPublishOpen(true)}
                        >
                            <Save className="size-4"/>
                            Publish Policy
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <PolicyPublishDialog
                open={publishOpen}
                onOpenChange={setPublishOpen}
                context={PolicyModel.getPolicyMutationContext(snapshot)}
                draft={draft}
                onPublished={handlePublished}
            />
        </div>
    );
}