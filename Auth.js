// ------------------------------------------------------------------------
// Auth & Admin Functions
// ------------------------------------------------------------------------

function checkAdmin() {
    try {
        const userEmail = Session.getActiveUser().getEmail();
        var sheet = _getSheet(SHEET_NAMES.ADMINS);
        if (sheet.getLastRow() === 1 && userEmail) {
            sheet.appendRow([userEmail, "admin"]);
        }
        var data = sheet.getDataRange().getValues();
        var isAdmin = false;
        for (var i = 1; i < data.length; i++) {
            if (data[i][0].toString().toLowerCase() === userEmail.toLowerCase() &&
                data[i][1].toString().toLowerCase() === 'admin') {
                isAdmin = true;
                break;
            }
        }
        return { isAdmin: isAdmin, email: userEmail };
    } catch (e) {
        return { isAdmin: false, error: e.toString() };
    }
}

// ------------------------------------------------------------------------
// Security Setup
// ------------------------------------------------------------------------

function setupSecurity() {
    var secret = '6LfrHlUsAAAAANybDlLUR0_MHtL231hQZxoCS8Ut';
    PropertiesService.getScriptProperties().setProperty('RECAPTCHA_SECRET', secret);
    console.log("Secret Key saved securely to Script Properties.");
}

function authorizeScript() {
    try {
        console.log("Checking permissions...");
        var response = UrlFetchApp.fetch("https://www.google.com");
        console.log("Authorization Successful: " + response.getResponseCode());
    } catch (e) {
        console.log("Authorization Needed: " + e.toString());
    }
}
