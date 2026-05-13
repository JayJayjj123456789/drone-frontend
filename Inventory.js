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
