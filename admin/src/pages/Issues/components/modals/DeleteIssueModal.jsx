import React from "react";
import { Trash2, AlertCircle } from "lucide-react";
import Modal from "../../../../components/common/Modal";
import { Button } from "../../../../components/ui/button";
import { LoadingSpinner } from "../../../../components/common/LoadingState";
import { useIssuesStore } from "../../../../store/useIssuesStore";
import { useEvent } from "../../../../context/EventContext";

const DeleteIssueModal = () => {
    const { eventSlug } = useEvent();
    const {
        modals,
        closeModal,
        selectedIssue,
        deleteIssue,
        isSubmitting
    } = useIssuesStore();

    return (
        <Modal
            isOpen={modals.delete}
            onClose={() => closeModal("delete")}
            title="Delete Issue"
            size="md"
        >
            <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                    <AlertCircle className="h-6 w-6 text-red-500 shrink-0" />
                    <div>
                        <p className="font-semibold text-red-500">Are you absolutely sure?</p>
                        <p className="text-xs text-red-400">This will permanently delete "{selectedIssue?.title}". All associated data, including team assignments and PR history, will be lost.</p>
                    </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-border">
                    <Button type="button" variant="ghost" onClick={() => closeModal("delete")}>
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={isSubmitting}
                        onClick={() => deleteIssue(eventSlug)}
                        className="bg-red-600 hover:bg-red-700 text-white"
                    >
                        {isSubmitting ? <LoadingSpinner size="sm" /> : <Trash2 className="h-4 w-4 mr-2" />}
                        {isSubmitting ? "Deleting..." : "Permanently Delete"}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

export default DeleteIssueModal;
