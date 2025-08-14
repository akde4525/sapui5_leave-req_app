sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast"
], function (Controller, MessageToast) {
    "use strict";

    return Controller.extend("leavereqapp.controller.Login", {
        onInit: function () {
            const oModel = new sap.ui.model.json.JSONModel("model/data.json");
            this.getOwnerComponent().setModel(oModel, "dataModel");
        },

        onLogin: function () {
            const empId = this.byId("empId").getValue();
            const role = this.byId("roleSelect").getSelectedKey();
            const oModel = this.getOwnerComponent().getModel("dataModel");
            const users = oModel.getProperty("/users");

       
            oModel.setProperty("/loggedInUser", null);

            const matchedUser = users.find(user => user.employeeId === empId && user.role === role);

            if (matchedUser) {
                oModel.setProperty("/loggedInUser", matchedUser);
                oModel.refresh(true);

                localStorage.setItem("loggedInUser", JSON.stringify(matchedUser));

                MessageToast.show("Login successful: " + matchedUser.name + " (" + role + ")");

                const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
                if (role === "employee") {
                    oRouter.navTo("employeeDashboard");
                } else if (role === "manager") {
                    oRouter.navTo("managerDashboard");
                }
            } else {
                MessageToast.show("Invalid Employee ID or Role");
            }
        }
    });
});
