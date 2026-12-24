import React from "react";
import CreateIssueModal from "./modals/CreateIssueModal";
import EditIssueModal from "./modals/EditIssueModal";
import DeleteIssueModal from "./modals/DeleteIssueModal";
import PRReviewModal from "./modals/PRReviewModal";
import SubmitPRModal from "./modals/SubmitPRModal";
import FetchPRsModal from "./modals/FetchPRsModal";
import BulkImportModal from "./modals/BulkImportModal";
import LeaderboardModal from "./modals/LeaderboardModal";

const IssueModals = () => {
    return (
        <>
            <CreateIssueModal />
            <EditIssueModal />
            <DeleteIssueModal />
            <PRReviewModal />
            <SubmitPRModal />
            <FetchPRsModal />
            <BulkImportModal />
            <LeaderboardModal />
        </>
    );
};

export default IssueModals;
