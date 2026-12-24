import React from "react";
import { Plus } from "lucide-react";
import Modal from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/common/LoadingState";
import { useIssuesStore } from "@/store/useIssuesStore";
import { useEvent } from "@/context/EventContext";

const CreateIssueModal = () => {
    const { eventSlug } = useEvent();
    const {
        modals,
        closeModal,
        formData,
        updateFormData,
        createIssue,
        isSubmitting
    } = useIssuesStore();

    const onSubmit = async (e) => {
        e.preventDefault();
        await createIssue(eventSlug);
    };

    return (
        <Modal
            isOpen={modals.create}
            onClose={() => closeModal("create")}
            title="Add New Issue"
            size="md"
        >
            <form onSubmit={onSubmit} className="space-y-4">
                <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Issue Title</label>
                    <input
                        type="text"
                        required
                        value={formData.title}
                        onChange={(e) => updateFormData({ title: e.target.value })}
                        placeholder="e.g., Fix Navigation Bug"
                        className="w-full px-4 py-2 bg-secondary/50 border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-[rgba(var(--accent-rgb),0.5)]"
                    />
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">GitHub Issue URL</label>
                    <input
                        type="url"
                        value={formData.issueUrl}
                        onChange={(e) => updateFormData({ issueUrl: e.target.value })}
                        placeholder="https://github.com/..."
                        className="w-full px-4 py-2 bg-secondary/50 border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-[rgba(var(--accent-rgb),0.5)]"
                    />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">Difficulty</label>
                        <select
                            value={formData.difficulty}
                            onChange={(e) => updateFormData({ difficulty: e.target.value })}
                            className="w-full px-4 py-2 bg-secondary/50 border border-border rounded-xl text-foreground focus:outline-none"
                        >
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-foreground">Success Points</label>
                        <input
                            type="number"
                            value={formData.successPoints}
                            onChange={(e) => updateFormData({ successPoints: parseInt(e.target.value) })}
                            className="w-full px-4 py-2 bg-secondary/50 border border-border rounded-xl text-foreground"
                        />
                    </div>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-border">
                    <Button type="button" variant="ghost" onClick={() => closeModal("create")}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? <LoadingSpinner size="sm" /> : <Plus className="h-4 w-4 mr-2" />}
                        {isSubmitting ? "Creating..." : "Create Issue"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
};

export default CreateIssueModal;
