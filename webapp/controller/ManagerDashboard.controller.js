sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast"
], function (Controller, MessageToast) {
    "use strict";

    return Controller.extend("leavereqapp.controller.ManagerDashboard", {
        onInit: function () {
            const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.getRoute("managerDashboard").attachMatched(this.onRouteMatched, this);
        },

        onRouteMatched: function () {
            const oModel = this.getOwnerComponent().getModel("dataModel");

            let user = oModel.getProperty("/loggedInUser");
            if (!user) {
                const storedUser = localStorage.getItem("loggedInUser");
                if (storedUser) {
                    user = JSON.parse(storedUser);
                    oModel.setProperty("/loggedInUser", user);
                }
            }

            if (!user || user.role !== "manager") {
                MessageToast.show("Access denied. Only managers can view this page.");
                return;
            }

            const storedRequests = localStorage.getItem("leaveRequests");
            if (storedRequests) {
                const parsedRequests = JSON.parse(storedRequests);
                oModel.setProperty("/leaveRequests", parsedRequests);
            }

            const allRequests = oModel.getProperty("/leaveRequests") || [];
            const myRequests = allRequests.filter(r => r.managerId === user.employeeId);
            oModel.setProperty("/myTeamRequests", myRequests);

            const oTable = this.byId("managerLeaveTable");
            if (oTable) {
                oTable.bindItems({
                    path: "dataModel>/myTeamRequests",
                    template: oTable.getBindingInfo("items").template
                });
            }
        },

        onApprove: function (oEvent) {
            this.updateStatus(oEvent, "Approved");
        },

        onReject: function (oEvent) {
            this.updateStatus(oEvent, "Rejected");
        },

        updateStatus: function (oEvent, status) {
            const oModel = this.getOwnerComponent().getModel("dataModel");
            const oItem = oEvent.getSource().getParent().getParent();
            const context = oItem.getBindingContext("dataModel");
            const request = context.getObject();

            request.status = status;

            const allRequests = oModel.getProperty("/leaveRequests");
            const updatedRequests = allRequests.map(r => r.requestId === request.requestId ? request : r);
            oModel.setProperty("/leaveRequests", updatedRequests);
            localStorage.setItem("leaveRequests", JSON.stringify(updatedRequests));

            MessageToast.show("Request " + status + "!");
        }
    });
});
