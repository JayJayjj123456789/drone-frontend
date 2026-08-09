/**
 * JTC Smartpilot x Drone Delivery โรงเรียนพิมายวิทยา - Server Side Script
 * แยกโครงสร้างไฟล์ย่อยเพื่อความง่ายต่อการจัดการ
 */

const SHEET_NAMES = {
  ADMINS: "Admins",
  MENU: "Menu",
  ORDERS: "Orders"
};

// ========== SERVE IMAGE AS DATA URL ==========
function getDroneImageUrl() {
  try {
    const file = DriveApp.getFileById('1rcxcvt-4WWDcHQSfkQk03c_MKZKdAPOr');
    const blob = file.getBlob();
    const base64 = Utilities.base64Encode(blob.getBytes());
    return "data:image/png;base64," + base64;
  } catch (e) {
    Logger.log("ข้อผิดพลาด: " + e);
  }
  return null;
}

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
  var ssId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID') || DEFAULT_SPREADSHEET_ID;
  var ss = SpreadsheetApp.openById(ssId);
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
// Spreadsheet Link (สำหรับสแตนด์อโลนโปรเจกต์)
// ------------------------------------------------------------------------
var DEFAULT_SPREADSHEET_ID = '1K_1npn9KYWkTXk86878CDQOd_isc5N6OLzR6Y9QUaNw';

function setSpreadsheetId(id) {
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', id);
  return { success: true, message: "Spreadsheet ID บันทึกเรียบร้อย" };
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
    sorted.sort(function (a, b) { return b.score - a.score; });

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
    sorted.sort(function (a, b) { return b.count - a.count; });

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
// Dashboard Data
// ------------------------------------------------------------------------
function getDashboardData() {
  try {
    var ordersSheet = _getSheet(SHEET_NAMES.ORDERS);
    var menuSheet = _getSheet(SHEET_NAMES.MENU);
    var orderData = ordersSheet.getDataRange().getValues();
    var menuData = menuSheet.getDataRange().getValues();

    var totalSales = 0;
    var totalOrders = 0;
    var categorySales = {};
    var productSales = {};

    for (var i = 1; i < orderData.length; i++) {
      var orderTotal = parseFloat(orderData[i][5]) || 0;
      totalSales += orderTotal;
      totalOrders++;

      var itemsJson = orderData[i][7];
      if (itemsJson) {
        try {
          var items = JSON.parse(itemsJson);
          for (var j = 0; j < items.length; j++) {
            var pid = items[j].id.toString();
            var qty = items[j].qty || 1;
            var price = items[j].price || 0;
            productSales[pid] = productSales[pid] || { name: items[j].name, sold: 0, revenue: 0 };
            productSales[pid].sold += qty;
            productSales[pid].revenue += qty * price;
          }
        } catch (e) { }
      }
    }

    var topProducts = [];
    for (var pid in productSales) {
      topProducts.push(productSales[pid]);
    }
    topProducts.sort(function (a, b) { return b.revenue - a.revenue; });
    topProducts = topProducts.slice(0, 5);

    var totalProducts = menuData.length - 1;
    var avgOrder = totalOrders > 0 ? Math.round(totalSales / totalOrders) : 0;

    return {
      totalSales: totalSales,
      totalOrders: totalOrders,
      avgOrder: avgOrder,
      totalProducts: totalProducts,
      categoryData: [],
      topProducts: topProducts
    };
  } catch (e) {
    Logger.log("Dashboard Error: " + e.toString());
    return { totalSales: 0, totalOrders: 0, avgOrder: 0, totalProducts: 0, categoryData: [], topProducts: [] };
  }
}


// ------------------------------------------------------------------------
// AI Slip Verification (Server-Side)
// ------------------------------------------------------------------------
function verifySlipWithAI(base64Image, expectedAmount) {
  var apiKey = PropertiesService.getScriptProperties()
    .getProperty('OPENROUTER_API_KEY');

  if (!apiKey) {
    return { verified: false, amount: 0, reason: "ไม่พบ API Key" };
  }

  // Compress image to reduce token usage
  var compressedBase64 = compressImage(base64Image, 800, 0.7);

  var payload = {
    model: "nvidia/nemotron-nano-12b-v2-vl:free",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: {
              url: "data:image/jpeg;base64," + compressedBase64,
              detail: "low"
            }
          },
          {
            type: "text",
            text: "Thai bank transfer slip. Expected: " + expectedAmount + " THB.\nFind: transfer amount, date, sender, receiver.\nReply ONLY valid JSON, no markdown:\n{\"verified\":true/false,\"amount\":0,\"reason\":\"\"}"
          }
        ]
      }
    ],
    max_tokens: 100,
    temperature: 0
  };

  var options = {
    method: "post",
    contentType: "application/json",
    headers: {
      "Authorization": "Bearer " + apiKey,
      "HTTP-Referer": "https://script.google.com",
      "X-Title": "Slip Verifier"
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    var response = UrlFetchApp.fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      options
    );
    var json = JSON.parse(response.getContentText());

    if (!json.choices || !json.choices[0] || !json.choices[0].message) {
      return { verified: false, amount: 0, reason: "ได้รับการตอบกลับจาก AI ไม่ถูกต้อง" };
    }

    var text = json.choices[0].message.content.trim();
    text = text.replace(/```json|```/g, "").trim();

    var jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return { verified: false, amount: 0, reason: "AI ตอบกลับไม่ตรง format" };

  } catch (e) {
    return { verified: false, amount: 0, reason: "เรียก AI ไม่สำเร็จ: " + e.message };
  }
}

// Compress image by resizing and reducing quality
function compressImage(base64, maxSize, quality) {
  try {
    var blob = Utilities.newBlob(Utilities.base64Decode(base64), 'image/jpeg', 'slip.jpg');
    var img = ImagesService.createImage(blob);

    var w = img.getWidth();
    var h = img.getHeight();

    if (w > maxSize || h > maxSize) {
      if (w > h) {
        h = Math.round(h * maxSize / w);
        w = maxSize;
      } else {
        w = Math.round(w * maxSize / h);
        h = maxSize;
      }
      img = img.resize(w, h);
    }

    var compressed = img.getAs('image/jpeg');
    compressed.setContentType('image/jpeg');
    return Utilities.base64Encode(compressed.getBytes());
  } catch (e) {
    // If compression fails, return original
    return base64;
  }
}

// AI Chat with menu and stock info
function sendChatWithAI(userMessage) {
  var apiKey = PropertiesService.getScriptProperties().getProperty('OPENROUTER_API_KEY');
  if (!apiKey) {
    return { reply: "ไม่พบ API Key" };
  }

  // Get menu data for context
  var menuSheet = _getSheet(SHEET_NAMES.MENU);
  var menuData = menuSheet.getDataRange().getValues();
  var menuList = [];
  for (var i = 1; i < menuData.length; i++) {
    menuList.push({
      id: menuData[i][0],
      name: menuData[i][1],
      category: menuData[i][2],
      price: menuData[i][3],
      stock: menuData[i][4]
    });
  }

  var systemPrompt = "You are a helpful Thai restaurant AI assistant. Answer questions about menu items, stock availability, prices, and recommendations. Always respond in Thai. Menu: " + JSON.stringify(menuList);

  var payload = {
    model: "google/gemma-4-26b-a4b-it:free",
    messages: [
      {
        role: "system",
        content: systemPrompt
      },
      {
        role: "user",
        content: userMessage
      }
    ],
    max_tokens: 200,
    temperature: 0.7
  };

  var options = {
    method: "post",
    contentType: "application/json",
    headers: {
      "Authorization": "Bearer " + apiKey,
      "HTTP-Referer": "https://script.google.com",
      "X-Title": "Menu Assistant"
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    var response = UrlFetchApp.fetch("https://openrouter.ai/api/v1/chat/completions", options);
    var responseText = response.getContentText();
    Logger.log("Chat API Response: " + responseText.substring(0, 500));

    var json = JSON.parse(responseText);

    // Check for API error
    if (json.error) {
      Logger.log("Chat API Error: " + JSON.stringify(json.error));
      return { reply: "API Error: " + (json.error.message || JSON.stringify(json.error)) };
    }

    // Check choices array
    if (!json.choices || !json.choices[0]) {
      Logger.log("No choices in response: " + JSON.stringify(json));
      return { reply: "ได้รับการตอบกลับจาก AI ไม่ถูกต้อง: " + JSON.stringify(json).substring(0, 200) };
    }

    // Check message
    if (!json.choices[0].message) {
      Logger.log("No message in choice: " + JSON.stringify(json.choices[0]));
      return { reply: "AI ตอบกลับไม่มี message field" };
    }

    var reply = json.choices[0].message.content;
    if (!reply || reply.trim() === "") {
      Logger.log("Empty reply from AI");
      return { reply: "AI ตอบกลับว่างเปล่า" };
    }

    return { reply: reply.trim() };
  } catch (e) {
    Logger.log("Chat Exception: " + e.toString());
    return { reply: "เกิดข้อผิดพลาด: " + e.message };
  }
}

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

// ------------------------------------------------------------------------
// Menu Management (Inventory)
// ------------------------------------------------------------------------

function getMenuItems() {
    var sheet = _getSheet(SHEET_NAMES.MENU);
    var data = sheet.getDataRange().getValues();
    var items = [];
    for (var i = 1; i < data.length; i++) {
        items.push({
            id: data[i][0],
            name: data[i][1],
            category: data[i][2],
            price: data[i][3],
            stock: data[i][4],
            img: data[i][5],
            desc: data[i][6]
        });
    }
    return items;
}

function addMenuItem(item) {
    if (!checkAdmin().isAdmin) return { success: false, message: "ไม่มีสิทธิ์ (Admin Only)" };
    try {
        var sheet = _getSheet(SHEET_NAMES.MENU);
        var newId = new Date().getTime().toString().slice(-6);
        sheet.appendRow([newId, item.name, item.category, item.price, item.stock, item.image, item.desc]);
        return { success: true, message: "เพิ่มสินค้าสำเร็จ" };
    } catch (e) { return { success: false, message: e.toString() }; }
}

function updateMenuItem(item) {
    var lock = LockService.getScriptLock();
    try {
        lock.waitLock(5000);
        if (!checkAdmin().isAdmin) return { success: false, message: "ไม่มีสิทธิ์ (Admin Only)" };

        var sheet = _getSheet(SHEET_NAMES.MENU);
        var data = sheet.getDataRange().getValues();
        var rowIndex = -1;

        // ค้นหาแถวที่ ID ตรงกัน
        for (var i = 1; i < data.length; i++) {
            if (data[i][0].toString() === item.id.toString()) {
                rowIndex = i + 1;
                break;
            }
        }

        if (rowIndex > 0) {
            sheet.getRange(rowIndex, 2).setValue(item.name);
            sheet.getRange(rowIndex, 3).setValue(item.category);
            sheet.getRange(rowIndex, 4).setValue(item.price);
            sheet.getRange(rowIndex, 5).setValue(item.stock);
            sheet.getRange(rowIndex, 7).setValue(item.desc);

            if (item.image && item.image.length > 0) {
                sheet.getRange(rowIndex, 6).setValue(item.image);
            }

            return { success: true, message: "แก้ไขสินค้าเรียบร้อย" };
        } else {
            return { success: false, message: "ไม่พบสินค้านี้ในระบบ" };
        }

    } catch (e) {
        return { success: false, message: "Error: " + e.toString() };
    } finally {
        lock.releaseLock();
    }
}

function deleteMenuItem(id) {
    if (!checkAdmin().isAdmin) return { success: false, message: "ไม่มีสิทธิ์ (Admin Only)" };
    try {
        var sheet = _getSheet(SHEET_NAMES.MENU);
        var data = sheet.getDataRange().getValues();
        for (var i = 1; i < data.length; i++) {
            if (data[i][0].toString() === id.toString()) {
                sheet.deleteRow(i + 1);
                return { success: true, message: "ลบเมนูสำเร็จ" };
            }
        }
        return { success: false, message: "ไม่พบข้อมูลเมนู" };
    } catch (e) { return { success: false, message: e.toString() }; }
}

// ------------------------------------------------------------------------
// Ordering System & Admin Order Management
// ------------------------------------------------------------------------

// Setup: Store OpenRouter API Key
function setupOpenRouterAPI() {
  var apiKey = "";
  PropertiesService.getScriptProperties().setProperty('OPENROUTER_API_KEY', apiKey);
  Logger.log("✅ OpenRouter API Key ตั้งค่าสำเร็จ");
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