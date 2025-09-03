sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/export/Spreadsheet",
    "sap/m/Dialog",
    "sap/m/TextArea",
    "sap/m/Button",
    "sap/m/Label"
], function (
    Controller, MessageToast, Filter, FilterOperator, Spreadsheet,
    Dialog, TextArea, Button, Label
) {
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
            const oItem = oEvent.getSource().getParent().getParent();
            const context = oItem.getBindingContext("dataModel");
            const request = context.getObject();

            const dialog = new Dialog({
                title: "Rejection Reason",
                content: [
                    new Label({ text: "Please enter the reason for rejection:", labelFor: "rejectReason" }),
                    new TextArea("rejectReason", {
                        width: "100%",
                        placeholder: "Type reason here..."
                    })
                ],
                beginButton: new Button({
                    text: "Reject",
                    type: "Reject",
                    press: () => {
                        const reason = sap.ui.getCore().byId("rejectReason").getValue().trim();
                        if (!reason) {
                            MessageToast.show("Please enter a reason.");
                            return;
                        }

                        request.status = "Rejected";
                        request.rejectionReason = reason;

                        const oModel = this.getOwnerComponent().getModel("dataModel");
                        const allRequests = oModel.getProperty("/leaveRequests");
                        const updatedRequests = allRequests.map(r =>
                            r.requestId === request.requestId ? request : r
                        );

                        oModel.setProperty("/leaveRequests", updatedRequests);
                        localStorage.setItem("leaveRequests", JSON.stringify(updatedRequests));

                        MessageToast.show("Request Rejected!");
                        dialog.close();
                    }
                }),
                endButton: new Button({
                    text: "Cancel",
                    press: () => dialog.close()
                }),
                afterClose: () => dialog.destroy()
            });

            dialog.open();
        },

        updateStatus: function (oEvent, status) {
    const oModel = this.getOwnerComponent().getModel("dataModel");
    const oItem = oEvent.getSource().getParent().getParent();
    const context = oItem.getBindingContext("dataModel");
    const request = context.getObject();

    request.status = status;

    const allRequests = oModel.getProperty("/leaveRequests");
    const updatedRequests = allRequests.map(r =>
        r.requestId === request.requestId ? request : r
    );

    oModel.setProperty("/leaveRequests", updatedRequests);
    localStorage.setItem("leaveRequests", JSON.stringify(updatedRequests));

    MessageToast.show("Request " + status + "!");
},

        onFilterChange: function () {
            const oTable = this.byId("managerLeaveTable");
            const oBinding = oTable.getBinding("items");

            const status = this.byId("statusFilter").getSelectedKey();
            const name = this.byId("nameFilter").getValue().toLowerCase();
            const type = this.byId("typeFilter").getSelectedKey();

            const filters = [];

            if (status) {
                filters.push(new Filter("status", FilterOperator.EQ, status));
            }
            if (name) {
                filters.push(new Filter("name", FilterOperator.Contains, name));
            }
            if (type) {
                filters.push(new Filter("type", FilterOperator.EQ, type));
            }

            oBinding.filter(filters);
        },

        onClearFilters: function () {
            this.byId("statusFilter").setSelectedKey("");
            this.byId("nameFilter").setValue("");
            this.byId("typeFilter").setSelectedKey("");

            this.onFilterChange();
            MessageToast.show("Filters cleared.");
        },

        onExportToExcel: function () {
            const oTable = this.byId("managerLeaveTable");
            const aCols = this.createColumnConfig();
            const aData = oTable.getBinding("items").getContexts().map(ctx => ctx.getObject());

            const oSheet = new Spreadsheet({
                workbook: { columns: aCols },
                dataSource: aData,
                fileName: "LeaveRequests.xlsx"
            });

            oSheet.build().then(() => {
                MessageToast.show("Excel exported successfully!");
            });
        },

        createColumnConfig: function () {
            return [
                { label: "Employee ID", property: "employeeId" },
                { label: "Name", property: "name" },
                { label: "From Date", property: "fromDate" },
                { label: "To Date", property: "toDate" },
                { label: "Reason", property: "reason" },
                { label: "Type of Leave", property: "type" },
                { label: "Status", property: "status" },
                { label: "Rejection Reason", property: "rejectionReason" }
            ];
        }
    });
});
