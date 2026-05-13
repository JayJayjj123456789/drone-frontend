/**
 * JTC Smartpilot x Drone Delivery โรงเรียนพิมายวิทยา - Server Side Script
 * แยกโครงสร้างไฟล์ย่อยเพื่อความง่ายต่อการจัดการ
 */

const SHEET_NAMES = {
    ADMINS: "Admins",
    MENU: "Menu",
    ORDERS: "Orders"
};

// ------------------------------------------------------------------------
// Core Functions
// ------------------------------------------------------------------------

function doGet() {
    return HtmlService.createTemplateFromFile('Index')
        .evaluate()
        .setTitle('JTC Smartpilot x Drone Delivery โรงเรียนพิมายวิทยา')
        .addMetaTag('viewport', 'width=device-width, initial-scale=1')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

function doPost(e) {
    return ContentService.createTextOutput("Access Denied 403: Forbidden");
}

function _getSheet(name) {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
        sheet = ss.insertSheet(name);
        if (name === SHEET_NAMES.ADMINS) {
            sheet.appendRow(["Email", "Role"]);
            sheet.getRange(1, 1, 1, 2).setFontWeight("bold").setBackground("#cccccc");
        } else if (name === SHEET_NAMES.MENU) {
            sheet.appendRow(["ID", "Name", "Category", "Price", "Stock", "ImageURL", "Description"]);
            sheet.getRange(1, 1, 1, 7).setFontWeight("bold").setBackground("#ffd966");
        } else if (name === SHEET_NAMES.ORDERS) {
            sheet.appendRow(["Timestamp", "Customer Name", "Phone", "Address", "Order Items", "Total Price", "Status", "Items JSON", "Slip Image"]);
            sheet.getRange(1, 1, 1, 9).setFontWeight("bold").setBackground("#efefef");
        }
    }
    return sheet;
}

// ------------------------------------------------------------------------
// AI Smart Cart Suggestion Engine
// ------------------------------------------------------------------------

/**
 * วิเคราะห์ Orders sheet เพื่อหาสินค้าที่มักถูกซื้อด้วยกัน (Association Rules)
 * @param {Array} cartItemIds - Array of product IDs ในตะกร้าปัจจุบัน
 * @param {number} limit - จำนวนสินค้าที่แนะนำสูงสุด
 * @returns {Array} Array of suggested product objects
 */
function getSmartSuggestions(cartItemIds, limit) {
    try {
        limit = limit || 4;
        var ordersSheet = _getSheet(SHEET_NAMES.ORDERS);
        var lastRow = ordersSheet.getLastRow();
        if (lastRow <= 1) return [];

        // โหลด orders ล่าสุด 200 รายการ
        var startRow = Math.max(2, lastRow - 199);
        var orderData = ordersSheet.getRange(startRow, 1, lastRow - startRow + 1, 9).getValues();

        // สร้าง co-occurrence matrix: นับว่าสินค้า A กับ B ถูกซื้อด้วยกันกี่ครั้ง
        var coOccurrence = {};
        var itemFrequency = {};

        for (var i = 0; i < orderData.length; i++) {
            var itemsJson = orderData[i][7]; // Column H = Items JSON
            if (!itemsJson) continue;

            var items;
            try {
                items = JSON.parse(itemsJson);
            } catch (e) {
                continue;
            }

            if (!Array.isArray(items)) continue;

            // เก็บ product IDs ใน order นี้
            var orderIds = [];
            for (var j = 0; j < items.length; j++) {
                var pid = items[j].id.toString();
                orderIds.push(pid);
                itemFrequency[pid] = (itemFrequency[pid] || 0) + 1;
            }

            // นับ co-occurrence
            for (var a = 0; a < orderIds.length; a++) {
                for (var b = 0; b < orderIds.length; b++) {
                    if (a === b) continue;
                    var key = orderIds[a] + '|' + orderIds[b];
                    coOccurrence[key] = (coOccurrence[key] || 0) + 1;
                }
            }
        }

        // คำนวณ confidence score สำหรับสินค้าในตะกร้า
        var scores = {};
        var cartIdSet = {};
        for (var ci = 0; ci < cartItemIds.length; ci++) {
            cartIdSet[cartItemIds[ci].toString()] = true;
        }

        for (var cartId in cartIdSet) {
            if (!cartIdSet.hasOwnProperty(cartId)) continue;
            for (var pid in itemFrequency) {
                if (!itemFrequency.hasOwnProperty(pid)) continue;
                if (cartIdSet[pid]) continue; // ข้ามสินค้าที่อยู่ในตะกร้าแล้ว

                var key = cartId + '|' + pid;
                var coCount = coOccurrence[key] || 0;
                if (coCount === 0) continue;

                // Confidence = P(B|A) = co-occurrence(A,B) / frequency(A)
                var confidence = coCount / (itemFrequency[cartId] || 1);

                // Support = co-occurrence(A,B) / total orders
                var totalOrders = orderData.length;
                var support = coCount / totalOrders;

                // Score = confidence * support * 100 (normalized)
                var score = confidence * support * 100;

                if (!scores[pid] || scores[pid].score < score) {
                    scores[pid] = { id: pid, score: score, confidence: confidence, coCount: coCount };
                }
            }
        }

        // เรียงตาม score มากไปน้อย
        var sorted = [];
        for (var sid in scores) {
            if (scores.hasOwnProperty(sid)) {
                sorted.push(scores[sid]);
            }
        }
        sorted.sort(function(a, b) { return b.score - a.score; });

        // ถ้าไม่มีข้อมูล co-occurrence → fallback: แนะนำสินค้าขายดี
        if (sorted.length === 0) {
            return getPopularItems(cartIdSet, limit);
        }

        // ดึงข้อมูลสินค้าจาก Menu sheet
        var menuSheet = _getSheet(SHEET_NAMES.MENU);
        var menuData = menuSheet.getDataRange().getValues();
        var menuMap = {};
        for (var m = 1; m < menuData.length; m++) {
            menuMap[menuData[m][0].toString()] = {
                id: menuData[m][0].toString(),
                name: menuData[m][1],
                category: menuData[m][2],
                price: menuData[m][3],
                stock: menuData[m][4],
                img: menuData[m][5],
                desc: menuData[m][6]
            };
        }

        var results = [];
        for (var s = 0; s < sorted.length && results.length < limit; s++) {
            var product = menuMap[sorted[s].id];
            if (product && product.stock > 0) {
                product.confidence = sorted[s].confidence;
                product.coCount = sorted[s].coCount;
                results.push(product);
            }
        }

        // ถ้าแนะนำไม่ครบ → เติมด้วยสินค้าขายดี
        if (results.length < limit) {
            var popular = getPopularItems(cartIdSet, limit - results.length, results);
            results = results.concat(popular);
        }

        return results;

    } catch (e) {
        Logger.log("Smart Suggestion Error: " + e.toString());
        return [];
    }
}

/**
 * Fallback: แนะนำสินค้าขายดี (popular items)
 */
function getPopularItems(excludeIds, limit, existingResults) {
    try {
        var ordersSheet = _getSheet(SHEET_NAMES.ORDERS);
        var lastRow = ordersSheet.getLastRow();
        if (lastRow <= 1) return [];

        var startRow = Math.max(2, lastRow - 199);
        var orderData = ordersSheet.getRange(startRow, 1, lastRow - startRow + 1, 9).getValues();

        var salesCount = {};
        for (var i = 0; i < orderData.length; i++) {
            var itemsJson = orderData[i][7];
            if (!itemsJson) continue;
            var items;
            try { items = JSON.parse(itemsJson); } catch (e) { continue; }
            if (!Array.isArray(items)) continue;

            for (var j = 0; j < items.length; j++) {
                var pid = items[j].id.toString();
                if (excludeIds[pid]) continue;
                // ข้ามสินค้าที่อยู่ใน existing results
                if (existingResults) {
                    var exists = false;
                    for (var er = 0; er < existingResults.length; er++) {
                        if (existingResults[er].id === pid) { exists = true; break; }
                    }
                    if (exists) continue;
                }
                salesCount[pid] = (salesCount[pid] || 0) + (items[j].qty || 1);
            }
        }

        var sorted = [];
        for (var pid in salesCount) {
            if (salesCount.hasOwnProperty(pid)) {
                sorted.push({ id: pid, count: salesCount[pid] });
            }
        }
        sorted.sort(function(a, b) { return b.count - a.count; });

        var menuSheet = _getSheet(SHEET_NAMES.MENU);
        var menuData = menuSheet.getDataRange().getValues();
        var menuMap = {};
        for (var m = 1; m < menuData.length; m++) {
            menuMap[menuData[m][0].toString()] = {
                id: menuData[m][0].toString(),
                name: menuData[m][1],
                category: menuData[m][2],
                price: menuData[m][3],
                stock: menuData[m][4],
                img: menuData[m][5],
                desc: menuData[m][6]
            };
        }

        var results = [];
        for (var s = 0; s < sorted.length && results.length < limit; s++) {
            var product = menuMap[sorted[s].id];
            if (product && product.stock > 0) {
                results.push(product);
            }
        }
        return results;

    } catch (e) {
        Logger.log("Popular Items Error: " + e.toString());
        return [];
    }
}

// ------------------------------------------------------------------------
// Template Include Helper (ใช้สำหรับแยกไฟล์ HTML ในอนาคต)
// ------------------------------------------------------------------------
function include(filename) {
    return HtmlService.createHtmlOutputFromFile(filename).getContent();
}