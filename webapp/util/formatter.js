sap.ui.define([], function () {
    "use strict";

    return {
        formatStatusWithReason: function (status, rejectionReason) {
            if (status === "Rejected" && rejectionReason) {
                return "Rejected (" + rejectionReason + ")";
            }
            return status;
        }
    };
});
