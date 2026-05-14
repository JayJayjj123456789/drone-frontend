// ------------------------------------------------------------------------
// Ordering System & Admin Order Management
// ------------------------------------------------------------------------

// Setup: Store OpenRouter API Key
// NOTE: Set the OPENROUTER_API_KEY in Google Apps Script Properties
// Do not hardcode API keys in source code
function setupOpenRouterAPI() {
  var apiKey = PropertiesService.getScriptProperties().getProperty('OPENROUTER_API_KEY');
  if (apiKey) {
    Logger.log("✅ OpenRouter API Key ตั้งค่าสำเร็จ");
  } else {
    Logger.log("⚠️  OpenRouter API Key ยังไม่ได้ตั้งค่า");
  }
}

function processOrder(orderData) {
    if (!orderData || !orderData.userInfo) return { success: false, message: "ข้อมูลไม่ถูกต้อง" };
    if (orderData.userInfo.name.length > 100) return { success: false, message: "ชื่อยาวเกินไป (สูงสุด 100 ตัวอักษร)" };

    // CAPTCHA verification (disabled for testing - re-enable in production)
    /*
    var secretKey = PropertiesService.getScriptProperties().getProperty('RECAPTCHA_SECRET');
    if (!secretKey) secretKey = '6LfrHlUsAAAAANybDlLUR0_MHtL231hQZxoCS8Ut';

    var token = orderData.captchaToken;
    if (!token) return { success: false, message: "กรุณายืนยันตัวตน (CAPTCHA Missing)" };

    try {
        var verifyUrl = 'https://www.google.com/recaptcha/api/siteverify';
        var payload = { 'secret': secretKey, 'response': token };
        var options = { 'method': 'post', 'payload': payload };
        var response = UrlFetchApp.fetch(verifyUrl, options);
        var json = JSON.parse(response.getContentText());
        if (!json.success) return { success: false, message: "การยืนยันตัวตนล้มเหลว (คุณอาจเป็นบอท)" };
    } catch (err) {
        if (err.toString().includes("script.external_request")) {
            return { success: false, message: "System Error: Developer needs to authorize script (Run 'authorizeScript')." };
        }
        return { success: false, message: "CAPTCHA Error: " + err.toString() };
    }
    */

    var lock = LockService.getScriptLock();
    try {
        lock.waitLock(10000);
        var orderSheet = _getSheet(SHEET_NAMES.ORDERS);
        var menuSheet = _getSheet(SHEET_NAMES.MENU);
        var menuData = menuSheet.getDataRange().getValues();
        var cart = orderData.cart;

        if (!cart || !Array.isArray(cart) || cart.length === 0) return { success: false, message: "ตะกร้าสินค้าว่างเปล่า" };

        var idRowMap = {};
        for (var i = 1; i < menuData.length; i++) {
            idRowMap[menuData[i][0].toString()] = i + 1;
        }

        for (var i = 0; i < cart.length; i++) {
            var item = cart[i];
            var rowIndex = idRowMap[item.id];
            if (!rowIndex) continue;
            var currentStock = menuSheet.getRange(rowIndex, 5).getValue();
            if (currentStock < item.qty) return { success: false, message: "สินค้าหมดหรือมีไม่พอ: " + item.name };
        }

        for (var i = 0; i < cart.length; i++) {
            var item = cart[i];
            var rowIndex = idRowMap[item.id];
            if (rowIndex) {
                var currentStock = menuSheet.getRange(rowIndex, 5).getValue();
                menuSheet.getRange(rowIndex, 5).setValue(currentStock - item.qty);
            }
        }

        var timestamp = new Date();
        var dateString = Utilities.formatDate(timestamp, "GMT+7", "dd/MM/yyyy HH:mm:ss");
        var itemsString = cart.map(function (i) { return i.name + " x" + i.qty; }).join(", ");
        var itemsJson = JSON.stringify(cart);
        var slipImage = orderData.slip || "-";
        var safeAddress = orderData.userInfo.address.toString().startsWith("=") ? "'" + orderData.userInfo.address : orderData.userInfo.address;
        
        var statusText = orderData.isAiVerified ? "รอตรวจสอบยอด (AI ตรวจสอบตรง ✅)" : "รอตรวจสอบยอด (Pending)";

        orderSheet.appendRow([
            "'" + dateString,
            orderData.userInfo.name,
            "'" + orderData.userInfo.phone,
            safeAddress,
            itemsString,
            orderData.total,
            statusText,
            itemsJson,
            slipImage
        ]);
        return { success: true, message: "สั่งซื้อสำเร็จ! กรุณารอแอดมินตรวจสอบยอดเงิน" };
    } catch (e) {
        return { success: false, message: "System Error: " + e.toString() };
    } finally {
        lock.releaseLock();
    }
}

function findOrder(contact) {
    var sheet = _getSheet(SHEET_NAMES.ORDERS);
    var data = sheet.getDataRange().getValues();
    var foundOrders = [];
    var startRow = Math.max(1, data.length - 500);

    for (var i = data.length - 1; i >= startRow; i--) {
        var rowContact = data[i][2].toString().replace("'", "");
        if (rowContact === contact.toString()) {
            foundOrders.push({
                timestamp: data[i][0],
                name: data[i][1],
                items: data[i][4],
                total: data[i][5],
                status: data[i][6]
            });
        }
    }
    if (foundOrders.length > 0) return { success: true, data: foundOrders };
    else return { success: false, message: "ไม่พบข้อมูลการสั่งซื้อ" };
}

function getOrders() {
    var sheet = _getSheet(SHEET_NAMES.ORDERS);
    var data = sheet.getDataRange().getValues();
    var orders = [];
    var startRow = Math.max(1, data.length - 100);

    for (var i = 1; i < data.length; i++) {
        var slipImg = (data[i].length > 8) ? data[i][8] : "";
        orders.push({
            rowIndex: i + 1,
            timestamp: data[i][0],
            name: data[i][1],
            phone: data[i][2],
            address: data[i][3],
            items: data[i][4],
            total: data[i][5],
            status: data[i][6],
            slip: slipImg
        });
    }
    return orders.reverse().slice(0, 100);
}

function updateOrderStatus(rowIndex, status) {
    try {
        var sheet = _getSheet(SHEET_NAMES.ORDERS);
        sheet.getRange(rowIndex, 7).setValue(status);
        return true;
    } catch (e) { return false; }
}

function cancelOrder(rowIndex) {
    var lock = LockService.getScriptLock();
    try {
        lock.waitLock(5000);
        var orderSheet = _getSheet(SHEET_NAMES.ORDERS);
        var menuSheet = _getSheet(SHEET_NAMES.MENU);
        var currentStatus = orderSheet.getRange(rowIndex, 7).getValue();
        if (currentStatus.toString().indexOf("ยกเลิก") !== -1) {
            return { success: false, message: "ออเดอร์นี้ถูกยกเลิกไปแล้ว" };
        }
        var itemsJson = orderSheet.getRange(rowIndex, 8).getValue();
        if (itemsJson && itemsJson.toString().trim() !== "") {
            try {
                var cartItems = JSON.parse(itemsJson);
                var menuData = menuSheet.getDataRange().getValues();
                var idRowMap = {};
                for (var i = 1; i < menuData.length; i++) {
                    idRowMap[menuData[i][0].toString()] = i + 1;
                }
                cartItems.forEach(function (item) {
                    var rIdx = idRowMap[item.id];
                    if (rIdx) {
                        var stock = menuSheet.getRange(rIdx, 5).getValue();
                        menuSheet.getRange(rIdx, 5).setValue(stock + item.qty);
                    }
                });
            } catch (e) { /* Ignore */ }
        }
        orderSheet.getRange(rowIndex, 7).setValue("ยกเลิก (คืนเงินที่สหกรณ์)");
        return { success: true, message: "ยกเลิกและคืนสต็อกเรียบร้อย" };
    } catch (e) {
        return { success: false, message: "Error: " + e.toString() };
    } finally {
        lock.releaseLock();
    }
}

function deleteOrder(rowIndex) {
    var lock = LockService.getScriptLock();
    try {
        lock.waitLock(5000);
        if (!checkAdmin().isAdmin) return { success: false, message: "ไม่มีสิทธิ์ (Admin Only)" };

        var orderSheet = _getSheet(SHEET_NAMES.ORDERS);
        orderSheet.deleteRow(rowIndex);
        return { success: true, message: "ลบรายการเรียบร้อย" };

    } catch (e) {
        return { success: false, message: "Error: " + e.toString() };
    } finally {
        lock.releaseLock();
    }
}
