sap.ui.define([
    "sap/ui/core/UIComponent",
    "leavereqapp/model/models",
    "sap/ui/model/json/JSONModel"

], (UIComponent, models, JSONModel) => {
    "use strict";

    return UIComponent.extend("leavereqapp.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            

            var oDataModel = new JSONModel("model/data.json");
            this.setModel(oDataModel, "dataModel");


            // enable routing
            this.getRouter().initialize();
        }
    });
});