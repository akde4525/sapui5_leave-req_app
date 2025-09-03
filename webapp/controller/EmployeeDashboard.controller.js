sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/ui/export/Spreadsheet",
    "leavereqapp/util/formatter"
], function (Controller, MessageToast, Spreadsheet, formatter) {
    "use strict";

    return Controller.extend("leavereqapp.controller.EmployeeDashboard", {
        formatter:  formatter,
        onInit: function () {
            const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.getRoute("employeeDashboard").attachMatched(this.onRouteMatched, this);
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

            if (!user || !user.employeeId) {
                this.byId("welcomeText").setText("Welcome!");
                return;
            }

            this.byId("welcomeText").setText("Welcome " + user.name + "!");

            const storedRequests = localStorage.getItem("leaveRequests");
            if (storedRequests) {
                const parsedRequests = JSON.parse(storedRequests);
                oModel.setProperty("/leaveRequests", parsedRequests);
            }

            this.filterMyLeaveRequests();
            this.calculateLeaveBalance();
            this.markLeaveDatesOnCalendar();
        },

        filterMyLeaveRequests: function () {
            const oModel = this.getOwnerComponent().getModel("dataModel");
            const user = oModel.getProperty("/loggedInUser");
            const allRequests = oModel.getProperty("/leaveRequests") || [];

            const myRequests = allRequests.filter(r => r.employeeId === user.employeeId);
            oModel.setProperty("/myLeaveRequests", myRequests);

            const oTable = this.byId("leaveTable");
            oTable.bindItems({
                path: "dataModel>/myLeaveRequests",
                template: oTable.getBindingInfo("items").template
            });
        },

calculateLeaveBalance: function () {
    const oModel = this.getOwnerComponent().getModel("dataModel");
    const user = oModel.getProperty("/loggedInUser");
    const allRequests = oModel.getProperty("/leaveRequests") || [];

    const myApprovedRequests = allRequests.filter(r =>
        r.employeeId === user.employeeId && r.status === "Approved"
    );

    const quotas = oModel.getProperty("/leaveQuotas/" + user.employeeId);

    const balance = {
        casual: quotas["Casual Leave"],
        sick: quotas["Sick Leave"],
        earned: quotas["Earned Leave"]
    };

    const typeMap = {
        "casual leave": "casual",
        "casual": "casual",
        "sick leave": "sick",
        "sick": "sick",
        "earned leave": "earned",
        "earned": "earned"
    };

    myApprovedRequests.forEach(r => {
        const key = typeMap[r.type?.toLowerCase()];
        if (key && balance[key] !== undefined) {
            const from = new Date(r.fromDate);
            const to = new Date(r.toDate);

            // Calculate number of days (inclusive)
            const timeDiff = to.getTime() - from.getTime();
            const days = Math.floor(timeDiff / (1000 * 3600 * 24)) + 1;

            balance[key] -= days;
        }
    });

    oModel.setProperty("/leaveBalance", balance);
},

       onSubmitLeave: function () {
            const oModel = this.getOwnerComponent().getModel("dataModel");
            const user = oModel.getProperty("/loggedInUser");

            if (!user || !user.employeeId) {
                MessageToast.show("User information is missing.");
                return;
            }

            const fromDate = this.byId("fromDate").getDateValue();
            const toDate = this.byId("toDate").getDateValue();
            const reason = this.byId("reason").getValue();
            const typeKey = this.byId("leaveType").getSelectedKey();
            const leaveTypes = {
                casual: "Casual Leave",
                sick: "Sick Leave",
                earned: "Earned Leave"
            };
            const type = leaveTypes[typeKey];

            if (!fromDate || !toDate || !reason || !type) {
                MessageToast.show("Please fill all fields.");
                return;
            }

            const allRequests = oModel.getProperty("/leaveRequests") || [];
            const myApprovedRequests = allRequests.filter(r =>
                r.employeeId === user.employeeId && r.status === "Approved"
            );

            const newFrom = new Date(fromDate);
            const newTo = new Date(toDate);

            const isOverlapping = myApprovedRequests.some(r => {
                const existingFrom = new Date(r.fromDate);
                const existingTo = new Date(r.toDate);
                return newFrom <= existingTo && newTo >= existingFrom;
            });

            if (isOverlapping) {
                MessageToast.show("Warning: Your requested leave overlaps with an existing approved leave.");
                return;
            }

            const formatDate = (date) => {
    return date.getFullYear() + "-" +
           String(date.getMonth() + 1).padStart(2, '0') + "-" +
           String(date.getDate()).padStart(2, '0');
};


            const newRequest = {
                requestId: "LR" + Math.floor(Math.random() * 10000),
                employeeId: user.employeeId,
                name: user.name,
                
                fromDate: formatDate(fromDate),
                toDate: formatDate(toDate),

                reason: reason,
                type: type,
                status: "Pending",
                managerId: user.managerId
            };

            allRequests.push(newRequest);
            oModel.setProperty("/leaveRequests", allRequests);
            localStorage.setItem("leaveRequests", JSON.stringify(allRequests));

            this.filterMyLeaveRequests();
            this.calculateLeaveBalance();
            this.markLeaveDatesOnCalendar();

            MessageToast.show("Leave request submitted!");

            this.byId("fromDate").setDateValue(null);
            this.byId("toDate").setDateValue(null);
            this.byId("reason").setValue("");
            this.byId("leaveType").setSelectedKey(null);
        },


        onDownloadExcel: function () {
            const oModel = this.getOwnerComponent().getModel("dataModel");
            const leaveDataRaw = oModel.getProperty("/myLeaveRequests");
        
            if (!Array.isArray(leaveDataRaw) || leaveDataRaw.length === 0) {
                sap.m.MessageToast.show("No leave history to download.");
                return;
            }
        
            const leaveData = JSON.parse(JSON.stringify(leaveDataRaw));
        
            const aCols = [
                { label: "From Date", property: "fromDate", type: "string" },
                { label: "To Date", property: "toDate", type: "string" },
                { label: "Type", property: "type", type: "string" },
                { label: "Reason", property: "reason", type: "string" },
                { label: "Status", property: "status", type: "string" }
            ];
        
            const oSpreadsheet = new Spreadsheet({
                    workbook: {
                        columns: aCols,
                        dataSource: leaveData,
                        context: {
                            application: 'Leave Request App',
                            sheetName: 'Leave History'
                        }
                    },
                    dataSource: leaveData,
                    fileName: "Leave_History.xlsx",
                    worker: false
                
            });
        
            oSpreadsheet.build()
                .then(() => {
                    sap.m.MessageToast.show("Download completed!");
                })
                .catch((err) => {
                    console.error("Excel download failed", err);
                    sap.m.MessageToast.show("Download failed.");
                });
        },

        markLeaveDatesOnCalendar: function () {
            const oModel = this.getOwnerComponent().getModel("dataModel");
            const user = oModel.getProperty("/loggedInUser");
            const allRequests = oModel.getProperty("/leaveRequests") || [];

            const calendar = this.byId("leaveCalendar");
            if (!calendar) return;

            calendar.destroySpecialDates();

    const approvedLeaves = allRequests.filter(r =>
        r.employeeId === user.employeeId && r.status === "Approved"
    );

    approvedLeaves.forEach(r => {
        const from = new Date(r.fromDate);
        const to = new Date(r.toDate);

        for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
            calendar.addSpecialDate(new sap.ui.unified.DateTypeRange({
                startDate: new Date(d),
                type: "Type07",
                tooltip: r.type + " - " + r.reason
            }));
        }
    });
}

        
    });
});



