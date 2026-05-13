# JTC Smartpilot x Drone Delivery - Agents Documentation

## Project Overview

**JTC Smartpilot x Drone Delivery** is an AI-powered e-commerce platform for Phimai Wittaya School's cooperative store. The system combines drone delivery, AI chatbot assistance, OCR payment verification, and real-time order tracking to create a modern, automated shopping experience.

---

## System Architecture

### Technology Stack

**Frontend:**
- HTML5, CSS3 (Bootstrap 5.3.0)
- JavaScript (Vanilla)
- Leaflet.js (Interactive Maps)
- Tesseract.js (OCR for payment slips)
- Google Fonts (Kanit, Poppins)
- Bootstrap Icons
- Animate.css

**Backend:**
- Google Apps Script (Server-side)
- Google Sheets (Database)
- Google reCAPTCHA v2 (Bot protection)

**External Services:**
- Leaflet Maps API
- Google reCAPTCHA
- Tesseract.js OCR Engine

---

## Core Agents & Components

### 1. **AI Shopping Assistant Agent**

**Location:** Frontend (`Scripts.html`)

**Purpose:** Natural language interface for product discovery and cart management

**Key Functions:**
- `sendChatMessage()` - Process user chat input
- Voice command support via microphone
- Product search and stock inquiry
- Automatic cart item addition based on conversation

**Capabilities:**
- Natural language understanding for Thai language
- Product name matching and fuzzy search
- Stock availability checking
- Price quotation
- Category-based recommendations

**User Interactions:**
```javascript
// Example chat triggers:
"มีน้ำไหม?" → Search for water/drinks
"ปากการาคาเท่าไร?" → Get pen prices
"เพิ่มขนมเลย์ 2 อัน" → Add 2 Lay's chips to cart
```

---

### 2. **OCR Payment Verification Agent**

**Location:** Frontend (`Scripts.html`)

**Purpose:** Automatic payment slip verification using Tesseract.js OCR

**Key Functions:**
- `processSlipImage()` - Extract text from uploaded payment slip
- `verifyPaymentAmount()` - Match detected amount with order total
- Image preprocessing for better OCR accuracy

**Workflow:**
1. User uploads payment slip image
2. OCR extracts text and numbers
3. Detects payment amount pattern
4. Compares with cart total (±5 THB tolerance)
5. Auto-marks order as "AI Verified ✅" if matched

**Technologies:**
- Tesseract.js v5
- Image preprocessing (grayscale, contrast adjustment)
- Pattern matching for Thai Baht amounts

**OCR Confidence Levels:**
- ✅ **Exact Match:** Amount = Total
- ✅ **Tolerance Match:** |Amount - Total| ≤ 5 THB
- ⚠️ **Manual Review:** Difference > 5 THB

---

### 3. **Order Management Agent**

**Location:** Backend (`Order.js`)

**Purpose:** Handle order lifecycle from creation to delivery

**Key Functions:**

#### `processOrder(orderData)`
- Validates user input (name ≤ 100 chars)
- Verifies reCAPTCHA token
- Checks stock availability
- Deducts inventory atomically
- Saves order with AI verification status
- Returns success/failure message

**Order Data Structure:**
```javascript
{
    userInfo: {
        name: "string",
        phone: "string",
        address: "string"
    },
    cart: [
        {id: "string", name: "string", qty: number, price: number}
    ],
    total: number,
    slip: "base64_image_string",
    captchaToken: "string",
    isAiVerified: boolean
}
```

#### `findOrder(contact)`
- Search orders by phone number
- Returns last 500 orders for performance
- Order status tracking

#### `getOrders()`
- Admin function to retrieve all orders
- Returns last 100 orders (reverse chronological)
- Includes payment slip images

#### `updateOrderStatus(rowIndex, status)`
- Update order fulfillment status
- Status options:
  - "รอตรวจสอบยอด (Pending)"
  - "รอตรวจสอบยอด (AI ตรวจสอบตรง ✅)"
  - "กำลังเตรียมของ (Preparing)"
  - "กำลังจัดส่ง (Delivering)"
  - "จัดส่งสำเร็จ (Delivered)"
  - "ยกเลิก (คืนเงินที่สหกรณ์)"

#### `cancelOrder(rowIndex)`
- Cancels order
- Automatically restores inventory stock
- Prevents duplicate cancellations
- Uses lock mechanism to prevent race conditions

#### `deleteOrder(rowIndex)`
- Admin-only function
- Permanently removes order record
- Does NOT restore stock (manual cleanup)

**Concurrency Control:**
- Uses `LockService.getScriptLock()` for atomic operations
- 5-10 second lock timeout
- Prevents inventory overselling

---

### 4. **Inventory Management Agent**

**Location:** Backend (`Inventory.js`)

**Purpose:** CRUD operations for product catalog

**Key Functions:**

#### `getMenuItems()`
- Retrieves all products from Google Sheets
- Returns array of product objects
- Called on page load and refresh

**Product Schema:**
```javascript
{
    id: "string (6-digit timestamp)",
    name: "string",
    category: "stationary | snack | general",
    price: number,
    stock: number,
    img: "url_string",
    desc: "string"
}
```

#### `addMenuItem(item)`
- Admin-only function
- Auto-generates unique 6-digit ID
- Adds new product to catalog
- Validates admin permission

#### `updateMenuItem(item)`
- Admin-only function
- Updates product details
- Supports partial updates (image optional)
- Uses lock mechanism for safety
- Finds product by ID, updates all fields

#### `deleteMenuItem(id)`
- Admin-only function
- Permanently removes product
- Deletes row from spreadsheet

**Stock Management:**
- Atomic stock deduction during order processing
- Stock restoration on order cancellation
- Real-time inventory tracking

---

### 5. **Authentication & Authorization Agent**

**Location:** Backend (`Auth.js`)

**Purpose:** User authentication and admin role management

**Key Functions:**

#### `checkAdmin()`
- Gets current user email via `Session.getActiveUser()`
- Checks against Admins sheet
- Auto-adds first user as admin
- Returns `{isAdmin: boolean, email: string}`

**Admin Sheet Structure:**
```
| Email                  | Role  |
|------------------------|-------|
| admin@school.ac.th     | admin |
```

#### `setupSecurity()`
- Stores reCAPTCHA secret key in Script Properties
- Called once during initial setup
- Secret: `6LfrHlUsAAAAANybDlLUR0_MHtL231hQZxoCS8Ut`

#### `authorizeScript()`
- Developer utility to trigger OAuth consent
- Tests `UrlFetchApp` permissions
- Required for external API calls (reCAPTCHA)

**Security Features:**
- reCAPTCHA v2 bot protection
- Email-based authentication
- Role-based access control (Admin vs User)
- Script Properties for secret storage
- XSS prevention (input sanitization)

---

### 6. **Drone Tracking & Maps Agent**

**Location:** Frontend (`Scripts.html`)

**Purpose:** Real-time drone position tracking and delivery visualization

**Key Functions:**
- `initMap()` - Initialize Leaflet map
- `updateDronePosition()` - Simulate drone movement
- Custom drone marker icon
- Route visualization
- ETA calculation

**Map Features:**
- OpenStreetMap tile layer
- Custom drone icon marker
- User location marker
- Delivery route polyline
- Zoom controls
- Touch/mobile optimized

**Tracking Workflow:**
1. User places order
2. Order status → "กำลังจัดส่ง (Delivering)"
3. Drone position updates every 2-3 seconds
4. Live ETA displayed
5. Status → "จัดส่งสำเร็จ (Delivered)" on arrival

---

## Data Flow Diagrams

### Order Processing Flow

```
[User] → [Cart] → [Checkout Page]
          ↓
    [Upload Slip]
          ↓
    [OCR Agent] → Extract Amount
          ↓
    [Verify Amount] → AI Verified? ✅/⚠️
          ↓
    [reCAPTCHA]
          ↓
    [processOrder()]
          ↓
    [Check Stock] → ❌ Out of Stock
          ↓ ✅ In Stock
    [Deduct Stock]
          ↓
    [Save to Orders Sheet]
          ↓
    [Success Response]
```

### Admin Order Management Flow

```
[Admin Dashboard]
        ↓
  [View Orders]
        ↓
┌───────┴───────┐
│               │
Update Status   Cancel Order
│               │
↓               ↓
[updateOrderStatus()]  [cancelOrder()]
│                      │
↓                      ↓
Sheet Updated          Stock Restored
                       + Status = "ยกเลิก"
```

---

## Google Sheets Database Schema

### 1. Admins Sheet

| Column | Type   | Description          |
|--------|--------|----------------------|
| Email  | string | User email address   |
| Role   | string | "admin" or other     |

**Purpose:** Authorization control

---

### 2. Menu Sheet

| Column      | Type   | Description                     |
|-------------|--------|---------------------------------|
| ID          | string | 6-digit unique identifier       |
| Name        | string | Product name (Thai)             |
| Category    | string | stationary/snack/general        |
| Price       | number | Price in THB                    |
| Stock       | number | Available quantity              |
| ImageURL    | string | Product image URL               |
| Description | string | Product details (Thai)          |

**Purpose:** Product catalog

**Indexes:**
- ID (primary key)
- Category (for filtering)

---

### 3. Orders Sheet

| Column      | Type   | Description                              |
|-------------|--------|------------------------------------------|
| Timestamp   | string | Order datetime (dd/MM/yyyy HH:mm:ss)     |
| Customer    | string | Customer name                            |
| Phone       | string | Phone number (prefixed with ')           |
| Address     | string | Delivery address                         |
| Order Items | string | Human-readable cart summary              |
| Total Price | number | Total amount in THB                      |
| Status      | string | Current order status                     |
| Items JSON  | string | JSON array of cart items                 |
| Slip Image  | string | Base64 or URL of payment slip            |

**Purpose:** Order records and tracking

**Status Values:**
- `รอตรวจสอบยอด (Pending)`
- `รอตรวจสอบยอด (AI ตรวจสอบตรง ✅)`
- `กำลังเตรียมของ (Preparing)`
- `กำลังจัดส่ง (Delivering)`
- `จัดส่งสำเร็จ (Delivered)`
- `ยกเลิก (คืนเงินที่สหกรณ์)`

---

## API Endpoints (Google Apps Script)

### Public Functions (Accessible via `google.script.run`)

#### User Functions
```javascript
getMenuItems()
// Returns: Array<MenuItem>

processOrder(orderData)
// Params: {userInfo, cart, total, slip, captchaToken, isAiVerified}
// Returns: {success: boolean, message: string}

findOrder(contact)
// Params: string (phone number)
// Returns: {success: boolean, data?: Array<Order>, message?: string}
```

#### Admin Functions
```javascript
checkAdmin()
// Returns: {isAdmin: boolean, email: string, error?: string}

getOrders()
// Returns: Array<Order> (last 100)

addMenuItem(item)
// Params: {name, category, price, stock, image, desc}
// Returns: {success: boolean, message: string}

updateMenuItem(item)
// Params: {id, name, category, price, stock, desc, image?}
// Returns: {success: boolean, message: string}

deleteMenuItem(id)
// Params: string
// Returns: {success: boolean, message: string}

updateOrderStatus(rowIndex, status)
// Params: number, string
// Returns: boolean

cancelOrder(rowIndex)
// Params: number
// Returns: {success: boolean, message: string}

deleteOrder(rowIndex)
// Params: number
// Returns: {success: boolean, message: string}
```

---

## Security Measures

### 1. **Bot Protection**
- Google reCAPTCHA v2 on order submission
- Server-side token verification
- Blocks automated attacks

### 2. **Input Validation**
- Name length limit (100 chars)
- Phone number format validation
- Price/stock range validation
- XSS prevention (escaping `=` in addresses)

### 3. **Authentication**
- Email-based user identification
- Role-based access control (RBAC)
- Admin-only functions protected

### 4. **Concurrency Control**
- Script locks on critical operations
- Prevents race conditions
- Atomic stock updates

### 5. **Data Sanitization**
- Single quotes prefixed to prevent formula injection
- Address field XSS prevention
- JSON payload validation

---

## Frontend Components

### Pages/Sections

1. **Home** (`#home`)
   - Hero section with drone animation
   - Feature showcase (Bento grid)
   - Call-to-action buttons

2. **Menu** (`#menu`)
   - Product grid with filters
   - Search functionality
   - Category tabs
   - Add to cart

3. **Location/Checkout** (`#location`)
   - Delivery form
   - Cart summary
   - Payment slip upload
   - reCAPTCHA
   - Order submission

4. **Track** (`#track`)
   - Drone map visualization
   - Order tracking by phone
   - Real-time status updates

5. **About** (`#about`)
   - Project team information
   - School details

6. **Admin Panel** (`#admin`)
   - Product management (CRUD)
   - Order management
   - Status updates
   - Payment slip viewer

---

## Key Features

### 1. **AI-Powered Chat Assistant**
- Natural language product search
- Stock availability inquiry
- Automatic cart addition
- Thai language support

### 2. **OCR Payment Verification**
- Automatic slip scanning
- Amount extraction
- Payment matching (±5 THB tolerance)
- Reduces manual verification workload

### 3. **Drone Delivery Tracking**
- Real-time GPS simulation
- Interactive map
- ETA calculation
- Route visualization

### 4. **Smart Inventory**
- Automatic stock deduction
- Overselling prevention
- Stock restoration on cancellation
- Low stock warnings

### 5. **Admin Dashboard**
- Order management interface
- Product CRUD operations
- Status workflow control
- Payment slip viewer

---

## Installation & Setup

### Prerequisites
1. Google Account with Apps Script access
2. Google Sheets for database
3. reCAPTCHA site key & secret key

### Setup Steps

1. **Create Google Sheets**
   - Create new spreadsheet
   - Rename to "JTC Smartpilot Database"

2. **Deploy Apps Script**
   - Open Tools → Script Editor
   - Copy `code.js`, `Auth.js`, `Inventory.js`, `Order.js`
   - Create HTML files: `Index.html`, `Scripts.html`, `Styles.html`
   - Run `setupSecurity()` function
   - Run `authorizeScript()` to grant permissions

3. **Configure reCAPTCHA**
   - Get keys from https://www.google.com/recaptcha
   - Update site key in `index.html`
   - Update secret in `setupSecurity()` function

4. **Deploy as Web App**
   - Click Deploy → New Deployment
   - Type: Web App
   - Execute as: Me
   - Access: Anyone
   - Copy web app URL

5. **Test the System**
   - Open web app URL
   - Check admin auto-assignment
   - Add sample products
   - Test order flow

---

## Performance Optimization

### Frontend
- Lazy loading for images
- Debounced search input
- Pagination for product lists
- Local storage for cart persistence

### Backend
- Limited row scans (last 100/500 records)
- Batch operations where possible
- Lock timeout limits (5-10s)
- Sheet indexing on ID columns

### Caching Strategy
- Menu items cached on frontend
- Admin status cached in session
- Map tiles cached by Leaflet

---

## Error Handling

### Common Errors

1. **"Authorization Needed"**
   - Run `authorizeScript()` function
   - Grant UrlFetchApp permissions

2. **"ข้อมูลไม่ถูกต้อง"**
   - Check orderData structure
   - Validate userInfo and cart fields

3. **"สินค้าหมดหรือมีไม่พอ"**
   - Stock validation failed
   - Reload menu to see current stock

4. **"การยืนยันตัวตนล้มเหลว"**
   - reCAPTCHA token expired
   - Bot detection triggered
   - Refresh page and retry

---

## Future Enhancements

### Planned Features
1. Real drone API integration
2. Payment gateway integration (PromptPay)
3. Email/SMS notifications
4. Customer accounts & order history
5. Advanced analytics dashboard
6. Multi-language support (English)
7. Progressive Web App (PWA)
8. Push notifications for order status

### AI Improvements
1. Voice command recognition
2. Product recommendation engine
3. Sentiment analysis for reviews
4. Chatbot conversation memory
5. Predictive inventory management

---

## Troubleshooting Guide

### Issue: Orders not saving
**Solution:**
- Check sheet names match `SHEET_NAMES` constants
- Verify `processOrder()` permissions
- Check lock timeout errors

### Issue: Admin panel not showing
**Solution:**
- Run `checkAdmin()` manually
- Verify email in Admins sheet
- Clear browser cache

### Issue: OCR not detecting amount
**Solution:**
- Use clear, high-contrast slip images
- Ensure amount is visible (not blurred)
- Check Tesseract.js is loaded
- Try preprocessing image manually

### Issue: Map not loading
**Solution:**
- Check Leaflet.js CDN availability
- Verify internet connection
- Check browser console for errors

---

## Contributing

### Code Style
- Use meaningful variable names (Thai comments OK)
- Follow existing indentation (4 spaces)
- Comment complex logic
- Use `try-catch` for external API calls

### Testing Checklist
- [ ] Test order flow (add to cart → checkout → submit)
- [ ] Test admin CRUD operations
- [ ] Test OCR with various slip formats
- [ ] Test on mobile devices
- [ ] Verify stock deduction accuracy
- [ ] Test concurrent order handling

---

## License & Credits

**Project:** JTC Smartpilot x Drone Delivery  
**School:** โรงเรียนพิมายวิทยา (Phimai Wittaya School)  
**Team:** JTC Smartpilot Team  

**Technologies Used:**
- Google Apps Script
- Bootstrap 5
- Leaflet.js
- Tesseract.js
- Google reCAPTCHA

---

## Contact & Support

For technical support or questions:
- Check documentation above
- Review code comments
- Test with mock data first
- Contact school cooperative administrator

---

## 🔧 How to Add New Functions (วิธีการเพิ่ม Function ใหม่)

### Overview

มี 2 กรณีหลักในการเพิ่ม function ใหม่:
1. **Frontend Function** - ทำงานฝั่ง Client (JavaScript ใน Scripts.html)
2. **Backend Function** - ทำงานฝั่ง Server (Google Apps Script)

---

### Case 1: Adding Frontend Functions

**เหมาะสำหรับ:** UI interactions, local data processing, animations, form validation

#### Example: Adding Wishlist System (ระบบรายการโปรด)

**Step 1: Add Code to `Scripts.html`**

```javascript
// =================================================================
// WISHLIST SYSTEM
// =================================================================

// Global variable
let wishlist = [];

/**
 * Add item to wishlist
 * @param {string} itemId - Product ID
 */
function addToWishlist(itemId) {
    const item = globalMenuItems.find(m => m.id === itemId);
    if (!item) {
        showToast('ไม่พบสินค้า', 'danger');
        return;
    }
    
    // Check if already in wishlist
    if (wishlist.some(w => w.id === itemId)) {
        showToast('มีในรายการโปรดแล้ว', 'warning');
        return;
    }
    
    wishlist.push(item);
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    updateWishlistUI();
    showToast('เพิ่มในรายการโปรดแล้ว ❤️', 'success');
}

/**
 * Remove item from wishlist
 * @param {string} itemId - Product ID
 */
function removeFromWishlist(itemId) {
    wishlist = wishlist.filter(w => w.id !== itemId);
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    updateWishlistUI();
    showToast('ลบออกจากรายการโปรด', 'info');
}

/**
 * Update wishlist badge count
 */
function updateWishlistUI() {
    const badge = document.getElementById('wishlistCount');
    if (badge) {
        badge.innerText = wishlist.length;
        badge.classList.toggle('d-none', wishlist.length === 0);
    }
}

/**
 * Load wishlist from localStorage
 */
function loadWishlist() {
    const saved = localStorage.getItem('wishlist');
    if (saved) {
        try {
            wishlist = JSON.parse(saved);
            updateWishlistUI();
        } catch (e) {
            console.error('Error loading wishlist:', e);
            wishlist = [];
        }
    }
}

/**
 * Display wishlist page
 */
function showWishlistPage() {
    const container = document.getElementById('wishlistContainer');
    if (!container) return;
    
    if (wishlist.length === 0) {
        container.innerHTML = '<p class="text-center text-muted">ไม่มีสินค้าในรายการโปรด</p>';
        return;
    }
    
    let html = '<div class="row g-3">';
    wishlist.forEach(item => {
        html += `
            <div class="col-md-4">
                <div class="card">
                    <img src="${item.img || 'placeholder.jpg'}" class="card-img-top" alt="${item.name}">
                    <div class="card-body">
                        <h5 class="card-title">${item.name}</h5>
                        <p class="card-text">${item.price} ฿</p>
                        <button class="btn btn-primary btn-sm" onclick="addToCart('${item.id}', 1)">
                            <i class="bi bi-cart-plus"></i> Add to Cart
                        </button>
                        <button class="btn btn-outline-danger btn-sm" onclick="removeFromWishlist('${item.id}')">
                            <i class="bi bi-heart-fill"></i> Remove
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    html += '</div>';
    container.innerHTML = html;
}
```

**Step 2: Add UI Elements to `index.html`**

```html
<!-- Add to Navbar -->
<li class="nav-item">
    <a class="nav-link px-3 position-relative" href="#" onclick="navigateTo('wishlist')">
        <i class="bi bi-heart-fill"></i> รายการโปรด
        <span id="wishlistCount" class="badge bg-danger rounded-pill d-none">0</span>
    </a>
</li>

<!-- Add Wishlist Section -->
<section id="wishlist" class="page-section">
    <div class="container py-5">
        <h2 class="fw-bold mb-4">
            <i class="bi bi-heart-fill text-danger"></i> รายการโปรด
        </h2>
        <div id="wishlistContainer"></div>
    </div>
</section>

<!-- Add Heart Button to Product Cards (in renderMenu function) -->
<button class="btn btn-sm btn-outline-danger" 
        onclick="addToWishlist('${item.id}')" 
        title="เพิ่มในรายการโปรด">
    <i class="bi bi-heart"></i>
</button>
```

**Step 3: Initialize on Page Load**

```javascript
window.addEventListener('DOMContentLoaded', () => {
    loadWishlist();  // ADD THIS LINE
    checkUserAndAdmin();
    loadMenu();
});

// Also update wishlist page when navigating
function navigateTo(page) {
    // ... existing code ...
    
    if (page === 'wishlist') {
        showWishlistPage();  // ADD THIS
    }
    
    // ... rest of code ...
}
```

---

### Case 2: Adding Backend Functions

**เหมาะสำหรับ:** Database operations, server-side logic, external API calls, admin functions

#### Example: Product Review System (ระบบรีวิวสินค้า)

**Step 1: Create New File `Review.js`**

```javascript
// ------------------------------------------------------------------------
// PRODUCT REVIEW SYSTEM
// ------------------------------------------------------------------------

/**
 * Add a new product review
 * @param {Object} reviewData - {productId, rating, comment}
 * @returns {Object} {success: boolean, message: string}
 */
function addReview(reviewData) {
    try {
        var sheet = _getSheet('Reviews');
        
        // Input validation
        if (!reviewData.productId || !reviewData.rating || !reviewData.comment) {
            return { success: false, message: "ข้อมูลไม่ครบถ้วน" };
        }
        
        if (reviewData.rating < 1 || reviewData.rating > 5) {
            return { success: false, message: "Rating ต้องอยู่ระหว่าง 1-5 ดาว" };
        }
        
        if (reviewData.comment.length > 500) {
            return { success: false, message: "ความคิดเห็นยาวเกินไป (สูงสุด 500 ตัวอักษร)" };
        }
        
        // Get authenticated user
        var userEmail = Session.getActiveUser().getEmail();
        if (!userEmail) {
            return { success: false, message: "กรุณาเข้าสู่ระบบ" };
        }
        
        // Check if user already reviewed this product
        var existingReviews = sheet.getDataRange().getValues();
        for (var i = 1; i < existingReviews.length; i++) {
            if (existingReviews[i][1] === reviewData.productId && 
                existingReviews[i][2] === userEmail) {
                return { success: false, message: "คุณรีวิวสินค้านี้ไปแล้ว" };
            }
        }
        
        // Save review
        var timestamp = new Date();
        var dateString = Utilities.formatDate(timestamp, "GMT+7", "dd/MM/yyyy HH:mm:ss");
        
        sheet.appendRow([
            dateString,
            reviewData.productId,
            userEmail,
            reviewData.rating,
            reviewData.comment,
            "approved"  // Status: approved, pending, rejected
        ]);
        
        return { success: true, message: "รีวิวสำเร็จ ขอบคุณครับ! 🌟" };
        
    } catch (e) {
        return { success: false, message: "Error: " + e.toString() };
    }
}

/**
 * Get all approved reviews for a product
 * @param {string} productId - Product ID
 * @returns {Array} Array of review objects
 */
function getReviews(productId) {
    try {
        var sheet = _getSheet('Reviews');
        var data = sheet.getDataRange().getValues();
        var reviews = [];
        
        for (var i = 1; i < data.length; i++) {
            if (data[i][1] === productId && data[i][5] === "approved") {
                reviews.push({
                    timestamp: data[i][0],
                    email: maskEmail(data[i][2]),
                    rating: data[i][3],
                    comment: data[i][4]
                });
            }
        }
        
        // Sort by newest first
        reviews.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        
        return reviews;
        
    } catch (e) {
        console.error('Error getting reviews:', e);
        return [];
    }
}

/**
 * Calculate average rating for a product
 * @param {string} productId - Product ID
 * @returns {number} Average rating (0-5)
 */
function getAverageRating(productId) {
    try {
        var reviews = getReviews(productId);
        if (reviews.length === 0) return 0;
        
        var sum = reviews.reduce(function(total, review) {
            return total + review.rating;
        }, 0);
        
        return parseFloat((sum / reviews.length).toFixed(1));
        
    } catch (e) {
        return 0;
    }
}

/**
 * Get review statistics for a product
 * @param {string} productId - Product ID
 * @returns {Object} {average, total, breakdown}
 */
function getReviewStats(productId) {
    try {
        var reviews = getReviews(productId);
        var breakdown = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0};
        
        reviews.forEach(function(r) {
            breakdown[r.rating]++;
        });
        
        return {
            average: getAverageRating(productId),
            total: reviews.length,
            breakdown: breakdown
        };
        
    } catch (e) {
        return { average: 0, total: 0, breakdown: {5:0, 4:0, 3:0, 2:0, 1:0} };
    }
}

/**
 * Mask email for privacy (helper function)
 * @param {string} email - Email address
 * @returns {string} Masked email
 */
function maskEmail(email) {
    if (!email) return "Anonymous";
    var parts = email.split("@");
    if (parts.length !== 2) return "Anonymous";
    
    var username = parts[0];
    var masked = username.substring(0, Math.min(3, username.length)) + "***";
    return masked + "@" + parts[1];
}

/**
 * Admin function: Moderate review
 * @param {number} rowIndex - Row number in sheet
 * @param {string} status - "approved" | "rejected"
 * @returns {Object} {success: boolean, message: string}
 */
function moderateReview(rowIndex, status) {
    if (!checkAdmin().isAdmin) {
        return { success: false, message: "ไม่มีสิทธิ์ (Admin Only)" };
    }
    
    try {
        var sheet = _getSheet('Reviews');
        
        if (status !== "approved" && status !== "rejected") {
            return { success: false, message: "สถานะไม่ถูกต้อง" };
        }
        
        sheet.getRange(rowIndex, 6).setValue(status);
        return { success: true, message: "อัพเดทสถานะเรียบร้อย" };
        
    } catch (e) {
        return { success: false, message: "Error: " + e.toString() };
    }
}
```

**Step 2: Add Sheet Initialization in `code.js`**

Update the `_getSheet` function:

```javascript
function _getSheet(name) {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
        sheet = ss.insertSheet(name);
        if (name === SHEET_NAMES.ADMINS) {
            // ... existing code ...
        } else if (name === SHEET_NAMES.MENU) {
            // ... existing code ...
        } else if (name === SHEET_NAMES.ORDERS) {
            // ... existing code ...
        } else if (name === 'Reviews') {
            // ADD THIS BLOCK
            sheet.appendRow(["Timestamp", "ProductID", "UserEmail", "Rating", "Comment", "Status"]);
            sheet.getRange(1, 1, 1, 6).setFontWeight("bold").setBackground("#d0e8ff");
        }
    }
    return sheet;
}
```

**Step 3: Call from Frontend (`Scripts.html`)**

```javascript
// =================================================================
// REVIEW SYSTEM - FRONTEND
// =================================================================

/**
 * Submit a product review
 * @param {string} productId - Product ID
 */
function submitReview(productId) {
    const rating = document.getElementById('reviewRating').value;
    const comment = document.getElementById('reviewComment').value;
    
    // Validation
    if (!rating || !comment) {
        showToast('กรุณากรอกข้อมูลให้ครบถ้วน', 'warning');
        return;
    }
    
    if (comment.trim().length < 10) {
        showToast('ความคิดเห็นสั้นเกินไป (อย่างน้อย 10 ตัวอักษร)', 'warning');
        return;
    }
    
    showLoading(true);
    
    google.script.run
        .withSuccessHandler(res => {
            showLoading(false);
            if (res.success) {
                showToast(res.message, 'success');
                document.getElementById('reviewForm').reset();
                loadReviews(productId);  // Reload reviews
                closeReviewModal();
            } else {
                showToast(res.message, 'danger');
            }
        })
        .withFailureHandler(err => {
            showLoading(false);
            showToast('เกิดข้อผิดพลาด: ' + err, 'danger');
        })
        .addReview({
            productId: productId,
            rating: parseInt(rating),
            comment: comment
        });
}

/**
 * Load and display reviews for a product
 * @param {string} productId - Product ID
 */
function loadReviews(productId) {
    google.script.run
        .withSuccessHandler(reviews => {
            renderReviews(reviews, productId);
        })
        .getReviews(productId);
    
    // Also load rating statistics
    google.script.run
        .withSuccessHandler(stats => {
            renderRatingStats(stats);
        })
        .getReviewStats(productId);
}

/**
 * Render reviews HTML
 * @param {Array} reviews - Array of review objects
 * @param {string} productId - Product ID
 */
function renderReviews(reviews, productId) {
    const container = document.getElementById('reviewsContainer');
    if (!container) return;
    
    if (reviews.length === 0) {
        container.innerHTML = `
            <div class="text-center text-muted py-4">
                <i class="bi bi-chat-dots fs-1"></i>
                <p class="mt-2">ยังไม่มีรีวิว เป็นคนแรกที่รีวิวสินค้านี้!</p>
            </div>
        `;
        return;
    }
    
    let html = '<div class="list-group">';
    
    reviews.forEach(review => {
        const stars = '⭐'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
        html += `
            <div class="list-group-item">
                <div class="d-flex justify-content-between align-items-start mb-2">
                    <div>
                        <span class="text-warning fs-5">${stars}</span>
                        <small class="text-muted d-block">${review.email}</small>
                    </div>
                    <small class="text-muted">${review.timestamp}</small>
                </div>
                <p class="mb-0">${escapeHtml(review.comment)}</p>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
}

/**
 * Render rating statistics
 * @param {Object} stats - Rating statistics
 */
function renderRatingStats(stats) {
    const container = document.getElementById('ratingStatsContainer');
    if (!container) return;
    
    const totalReviews = stats.total;
    
    let html = `
        <div class="mb-3">
            <div class="d-flex align-items-center gap-2">
                <span class="display-4 fw-bold">${stats.average}</span>
                <div>
                    <div class="text-warning">${'⭐'.repeat(Math.round(stats.average))}</div>
                    <small class="text-muted">${totalReviews} รีวิว</small>
                </div>
            </div>
        </div>
        <div class="rating-breakdown">
    `;
    
    for (let i = 5; i >= 1; i--) {
        const count = stats.breakdown[i] || 0;
        const percentage = totalReviews > 0 ? (count / totalReviews * 100).toFixed(0) : 0;
        
        html += `
            <div class="d-flex align-items-center gap-2 mb-1">
                <span class="text-warning" style="width: 60px;">${i} ⭐</span>
                <div class="progress flex-grow-1" style="height: 8px;">
                    <div class="progress-bar bg-warning" style="width: ${percentage}%"></div>
                </div>
                <span class="text-muted" style="width: 40px;">${count}</span>
            </div>
        `;
    }
    
    html += '</div>';
    container.innerHTML = html;
}

/**
 * Helper: Escape HTML to prevent XSS
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
```

**Step 4: Add Review UI to `index.html`**

```html
<!-- Add Review Modal -->
<div class="modal fade" id="reviewModal" tabindex="-1">
    <div class="modal-dialog modal-dialog-centered modal-lg">
        <div class="modal-content border-0 rounded-4 shadow">
            <div class="modal-header border-0">
                <h5 class="modal-title fw-bold">
                    <i class="bi bi-star-fill text-warning"></i> รีวิวสินค้า
                </h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body p-4">
                <!-- Rating Statistics -->
                <div id="ratingStatsContainer" class="mb-4 p-3 bg-light rounded-3"></div>
                
                <!-- Review Form -->
                <form id="reviewForm" onsubmit="event.preventDefault(); submitReview(currentProductId);">
                    <div class="mb-3">
                        <label class="form-label fw-bold">คะแนน</label>
                        <select id="reviewRating" class="form-select" required>
                            <option value="">เลือกคะแนน</option>
                            <option value="5">⭐⭐⭐⭐⭐ ดีมาก</option>
                            <option value="4">⭐⭐⭐⭐ ดี</option>
                            <option value="3">⭐⭐⭐ ปานกลาง</option>
                            <option value="2">⭐⭐ พอใช้</option>
                            <option value="1">⭐ ไม่ดี</option>
                        </select>
                    </div>
                    <div class="mb-3">
                        <label class="form-label fw-bold">ความคิดเห็น</label>
                        <textarea id="reviewComment" class="form-control" rows="4" 
                                  placeholder="แบ่งปันประสบการณ์ของคุณ..." 
                                  maxlength="500" required></textarea>
                        <small class="text-muted">สูงสุด 500 ตัวอักษร</small>
                    </div>
                    <button type="submit" class="btn btn-primary w-100 fw-bold">
                        <i class="bi bi-send-fill"></i> ส่งรีวิว
                    </button>
                </form>
                
                <hr class="my-4">
                
                <!-- Reviews List -->
                <h6 class="fw-bold mb-3">รีวิวจากผู้ใช้งาน</h6>
                <div id="reviewsContainer"></div>
            </div>
        </div>
    </div>
</div>

<!-- Add Review Button to Product Detail -->
<button class="btn btn-outline-warning" onclick="openReviewModal('PRODUCT_ID')">
    <i class="bi bi-star"></i> รีวิวสินค้า
</button>
```

---

### More Function Examples

#### 1. Coupon/Discount Code System

**Backend (`Coupon.js`):**

```javascript
function applyCoupon(code, total) {
    try {
        var sheet = _getSheet('Coupons');
        var data = sheet.getDataRange().getValues();
        
        for (var i = 1; i < data.length; i++) {
            if (data[i][0].toString().toUpperCase() === code.toUpperCase() && 
                data[i][4] === 'active') {
                
                var discountPercent = data[i][1];
                var minOrder = data[i][2];
                var maxDiscount = data[i][3];
                var usageLimit = data[i][5];
                var usageCount = data[i][6] || 0;
                
                // Check minimum order
                if (total < minOrder) {
                    return { 
                        success: false, 
                        message: "ยอดขั้นต่ำ " + minOrder + " บาท" 
                    };
                }
                
                // Check usage limit
                if (usageLimit > 0 && usageCount >= usageLimit) {
                    return { 
                        success: false, 
                        message: "คูปองถูกใช้ครบจำนวนแล้ว" 
                    };
                }
                
                // Calculate discount
                var discountAmount = total * (discountPercent / 100);
                if (maxDiscount > 0 && discountAmount > maxDiscount) {
                    discountAmount = maxDiscount;
                }
                
                // Increment usage count
                sheet.getRange(i + 1, 7).setValue(usageCount + 1);
                
                return { 
                    success: true, 
                    discount: discountAmount,
                    finalTotal: total - discountAmount,
                    code: code
                };
            }
        }
        
        return { success: false, message: "รหัสคูปองไม่ถูกต้องหรือหมดอายุ" };
        
    } catch (e) {
        return { success: false, message: "Error: " + e.toString() };
    }
}
```

**Coupons Sheet Structure:**
```
| Code     | Discount% | MinOrder | MaxDiscount | Status | UsageLimit | UsageCount |
|----------|-----------|----------|-------------|--------|------------|------------|
| SAVE10   | 10        | 100      | 50          | active | 100        | 0          |
| SCHOOL20 | 20        | 200      | 100         | active | 50         | 5          |
```

#### 2. Email Notification System

**Backend (`Notification.js`):**

```javascript
function sendOrderConfirmation(orderData) {
    try {
        if (!orderData.userInfo || !orderData.userInfo.email) {
            return { success: false, message: "ไม่มีอีเมล" };
        }
        
        var email = orderData.userInfo.email;
        var subject = "✅ ยืนยันการสั่งซื้อ - JTC Smartpilot Drone Delivery";
        
        var itemsList = orderData.cart.map(function(item) {
            return "• " + item.name + " x" + item.qty + " = " + (item.price * item.qty) + " ฿";
        }).join("\n");
        
        var body = "สวัสดีคุณ " + orderData.userInfo.name + "\n\n" +
                   "ขอบคุณที่ใช้บริการ JTC Smartpilot Drone Delivery! 🚁\n\n" +
                   "รายละเอียดคำสั่งซื้อ:\n" +
                   "━━━━━━━━━━━━━━━━━━━━\n" +
                   itemsList + "\n" +
                   "━━━━━━━━━━━━━━━━━━━━\n" +
                   "ยอดรวม: " + orderData.total + " บาท\n\n" +
                   "ที่อยู่จัดส่ง: " + orderData.userInfo.address + "\n" +
                   "เบอร์ติดต่อ: " + orderData.userInfo.phone + "\n\n" +
                   "สถานะ: " + (orderData.isAiVerified ? "รอตรวจสอบยอด (AI ตรวจสอบตรง ✅)" : "รอตรวจสอบยอด") + "\n\n" +
                   "ติดตามสถานะได้ที่: [WEB_URL]\n\n" +
                   "หากมีข้อสงสัย กรุณาติดต่อสหกรณ์โรงเรียนพิมายวิทยา\n\n" +
                   "ขอบคุณครับ 🙏";
        
        MailApp.sendEmail(email, subject, body);
        
        return { success: true };
        
    } catch (e) {
        Logger.log("Email Error: " + e.toString());
        return { success: false, message: e.toString() };
    }
}

function sendStatusUpdate(email, orderInfo, newStatus) {
    try {
        var subject = "📦 อัพเดทสถานะคำสั่งซื้อ - " + newStatus;
        
        var statusEmoji = {
            "กำลังเตรียมของ (Preparing)": "📦",
            "กำลังจัดส่ง (Delivering)": "🚁",
            "จัดส่งสำเร็จ (Delivered)": "✅",
            "ยกเลิก (คืนเงินที่สหกรณ์)": "❌"
        };
        
        var emoji = statusEmoji[newStatus] || "ℹ️";
        
        var body = "สถานะคำสั่งซื้อของคุณมีการเปลี่ยนแปลง\n\n" +
                   emoji + " สถานะปัจจุบัน: " + newStatus + "\n\n" +
                   "รายการสินค้า: " + orderInfo.items + "\n" +
                   "ยอดรวม: " + orderInfo.total + " ฿\n\n" +
                   "ติดตามได้ที่: [WEB_URL]";
        
        MailApp.sendEmail(email, subject, body);
        
        return { success: true };
        
    } catch (e) {
        Logger.log("Status email error: " + e.toString());
        return { success: false };
    }
}
```

#### 3. Product Recommendation Engine

**Frontend (`Scripts.html`):**

```javascript
function getRecommendations(currentProductId, limit = 3) {
    const currentItem = globalMenuItems.find(i => i.id === currentProductId);
    if (!currentItem) return [];
    
    // Strategy 1: Same category
    let recommendations = globalMenuItems.filter(i => 
        i.category === currentItem.category && 
        i.id !== currentProductId &&
        i.stock > 0
    );
    
    // Strategy 2: Similar price range (±20%)
    const priceMin = currentItem.price * 0.8;
    const priceMax = currentItem.price * 1.2;
    
    recommendations = recommendations.filter(i => 
        i.price >= priceMin && i.price <= priceMax
    );
    
    // Strategy 3: Popular items (in cart frequency)
    const cartHistory = JSON.parse(localStorage.getItem('cartHistory') || '[]');
    const itemFrequency = {};
    
    cartHistory.forEach(cart => {
        cart.forEach(item => {
            itemFrequency[item.id] = (itemFrequency[item.id] || 0) + 1;
        });
    });
    
    recommendations.sort((a, b) => {
        const freqA = itemFrequency[a.id] || 0;
        const freqB = itemFrequency[b.id] || 0;
        return freqB - freqA;
    });
    
    return recommendations.slice(0, limit);
}

function displayRecommendations(productId) {
    const recommendations = getRecommendations(productId);
    const container = document.getElementById('recommendationsContainer');
    
    if (!container || recommendations.length === 0) return;
    
    let html = '<h5 class="fw-bold mb-3">สินค้าแนะนำ</h5><div class="row g-3">';
    
    recommendations.forEach(item => {
        html += `
            <div class="col-md-4">
                <div class="card h-100">
                    <img src="${item.img || 'placeholder.jpg'}" class="card-img-top" alt="${item.name}">
                    <div class="card-body">
                        <h6 class="card-title">${item.name}</h6>
                        <p class="text-primary fw-bold">${item.price} ฿</p>
                        <button class="btn btn-sm btn-primary" onclick="addToCart('${item.id}', 1)">
                            <i class="bi bi-cart-plus"></i> Add
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
}
```

#### 4. Low Stock Alert System

**Backend (`Inventory.js`):**

```javascript
function checkLowStock() {
    try {
        var sheet = _getSheet(SHEET_NAMES.MENU);
        var data = sheet.getDataRange().getValues();
        var lowStockItems = [];
        var threshold = 10;  // แจ้งเตือนเมื่อเหลือน้อยกว่า 10
        
        for (var i = 1; i < data.length; i++) {
            var stock = data[i][4];
            if (stock < threshold && stock >= 0) {
                lowStockItems.push({
                    id: data[i][0],
                    name: data[i][1],
                    stock: stock,
                    category: data[i][2]
                });
            }
        }
        
        if (lowStockItems.length > 0) {
            notifyAdminLowStock(lowStockItems);
        }
        
        return lowStockItems;
        
    } catch (e) {
        Logger.log("Low stock check error: " + e.toString());
        return [];
    }
}

function notifyAdminLowStock(items) {
    try {
        var adminSheet = _getSheet(SHEET_NAMES.ADMINS);
        var admins = adminSheet.getDataRange().getValues();
        
        var itemsList = items.map(function(item) {
            return "• " + item.name + " (เหลือ " + item.stock + " ชิ้น)";
        }).join("\n");
        
        var subject = "⚠️ แจ้งเตือน: สินค้าใกล้หมด";
        var body = "สินค้าต่อไปนี้มีจำนวนคงเหลือน้อย:\n\n" + itemsList + 
                   "\n\nกรุณาตรวจสอบและเติมสต็อก";
        
        // Send to all admins
        for (var i = 1; i < admins.length; i++) {
            if (admins[i][1] === 'admin') {
                MailApp.sendEmail(admins[i][0], subject, body);
            }
        }
        
    } catch (e) {
        Logger.log("Admin notification error: " + e.toString());
    }
}

// Set up time-based trigger (run from Apps Script editor)
function setupLowStockTrigger() {
    // Delete existing triggers
    var triggers = ScriptApp.getProjectTriggers();
    triggers.forEach(function(trigger) {
        if (trigger.getHandlerFunction() === 'checkLowStock') {
            ScriptApp.deleteTrigger(trigger);
        }
    });
    
    // Create new daily trigger at 8 AM
    ScriptApp.newTrigger('checkLowStock')
        .timeBased()
        .atHour(8)
        .everyDays(1)
        .create();
    
    Logger.log("Low stock trigger created successfully");
}
```

---

### Best Practices Checklist

When adding new functions, follow these guidelines:

#### ✅ Code Quality

- [ ] **Meaningful Names** - Use descriptive function and variable names
  ```javascript
  // ✅ Good
  function calculateTotalWithDiscount(items, discountPercent) { }
  
  // ❌ Bad
  function calc(x, y) { }
  ```

- [ ] **Input Validation** - Always validate inputs
  ```javascript
  if (!productId || productId.trim() === '') {
      return { success: false, message: "Product ID is required" };
  }
  ```

- [ ] **Error Handling** - Wrap in try-catch
  ```javascript
  try {
      // Your code
  } catch (e) {
      return { success: false, message: "Error: " + e.toString() };
  }
  ```

- [ ] **Return Consistent Format** - Use {success, message, data?}
  ```javascript
  return { 
      success: true, 
      message: "Operation successful",
      data: resultData 
  };
  ```

#### ✅ Security

- [ ] **Check Admin Permission** - For sensitive operations
  ```javascript
  if (!checkAdmin().isAdmin) {
      return { success: false, message: "Unauthorized" };
  }
  ```

- [ ] **Use Locks** - For concurrent operations
  ```javascript
  var lock = LockService.getScriptLock();
  try {
      lock.waitLock(5000);
      // Critical section
  } finally {
      lock.releaseLock();
  }
  ```

- [ ] **Sanitize Input** - Prevent injection
  ```javascript
  var safeName = name.toString().replace(/[<>'"]/g, '');
  var safeFormula = value.toString().startsWith("=") ? "'" + value : value;
  ```

- [ ] **Rate Limiting** - Prevent abuse (use Script Properties to track)

#### ✅ Performance

- [ ] **Limit Data Fetch** - Don't load entire sheets if not needed
  ```javascript
  // Only get last 100 rows
  var lastRow = sheet.getLastRow();
  var startRow = Math.max(2, lastRow - 99);
  var data = sheet.getRange(startRow, 1, lastRow - startRow + 1, sheet.getLastColumn()).getValues();
  ```

- [ ] **Batch Operations** - Use setValues() instead of setValue() in loops
  ```javascript
  // ✅ Good - Batch update
  var values = [[val1], [val2], [val3]];
  sheet.getRange(1, 1, values.length, 1).setValues(values);
  
  // ❌ Bad - Loop
  for (var i = 0; i < 100; i++) {
      sheet.getRange(i + 1, 1).setValue(data[i]);
  }
  ```

- [ ] **Cache Data** - Store frequently accessed data in frontend
  ```javascript
  localStorage.setItem('menuCache', JSON.stringify(menuItems));
  ```

#### ✅ User Experience

- [ ] **Loading Indicators** - Show feedback during operations
  ```javascript
  showLoading(true);
  google.script.run
      .withSuccessHandler(res => {
          showLoading(false);
          // Handle response
      })
      .yourFunction();
  ```

- [ ] **Toast Messages** - Clear success/error messages
  ```javascript
  showToast('บันทึกสำเร็จ', 'success');
  showToast('เกิดข้อผิดพลาด', 'danger');
  ```

- [ ] **Form Validation** - Client-side validation first
  ```html
  <input type="text" required maxlength="100" pattern="[A-Za-zก-๙\s]+">
  ```

#### ✅ Documentation

- [ ] **JSDoc Comments** - Document function purpose and parameters
  ```javascript
  /**
   * Calculate order total with tax and shipping
   * @param {Array} items - Array of cart items
   * @param {number} taxRate - Tax rate (0-1)
   * @param {number} shippingCost - Flat shipping cost
   * @returns {Object} {subtotal, tax, shipping, total}
   */
  function calculateTotal(items, taxRate, shippingCost) {
      // Implementation
  }
  ```

- [ ] **Update agents.md** - Document new features in this file

---

### Deployment Checklist

After adding new functions:

1. **Test Locally**
   - [ ] Test with valid inputs
   - [ ] Test with invalid inputs
   - [ ] Test edge cases (empty, null, very large values)
   - [ ] Test on different screen sizes (if UI changes)

2. **Update Google Apps Script**
   - [ ] Copy new .js file to Apps Script project
   - [ ] Update existing files if modified
   - [ ] Run `setupSecurity()` or other setup functions if needed

3. **Update HTML Files**
   - [ ] Update index.html with new UI elements
   - [ ] Update Scripts.html with frontend functions
   - [ ] Update Styles.html with new CSS if needed

4. **Deploy New Version**
   - [ ] Go to Deploy → Manage Deployments
   - [ ] Click "Edit" on active deployment
   - [ ] Change version to "New version"
   - [ ] Add description of changes
   - [ ] Deploy

5. **Test Production**
   - [ ] Open web app URL
   - [ ] Test new functionality
   - [ ] Check browser console for errors
   - [ ] Test on mobile device

6. **Monitor**
   - [ ] Check Apps Script logs for errors
   - [ ] Monitor Google Sheets for data integrity
   - [ ] Get user feedback

---

### Common Patterns

#### Pattern 1: CRUD Operations

```javascript
// CREATE
function createItem(data) {
    try {
        var sheet = _getSheet('TableName');
        sheet.appendRow([data.field1, data.field2, data.field3]);
        return { success: true, message: "Created successfully" };
    } catch (e) {
        return { success: false, message: e.toString() };
    }
}

// READ
function getItem(id) {
    var sheet = _getSheet('TableName');
    var data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
        if (data[i][0] === id) {
            return { success: true, data: data[i] };
        }
    }
    return { success: false, message: "Not found" };
}

// UPDATE
function updateItem(id, newData) {
    var lock = LockService.getScriptLock();
    try {
        lock.waitLock(5000);
        var sheet = _getSheet('TableName');
        var data = sheet.getDataRange().getValues();
        for (var i = 1; i < data.length; i++) {
            if (data[i][0] === id) {
                sheet.getRange(i + 1, 2).setValue(newData.field2);
                return { success: true };
            }
        }
        return { success: false, message: "Not found" };
    } finally {
        lock.releaseLock();
    }
}

// DELETE
function deleteItem(id) {
    var lock = LockService.getScriptLock();
    try {
        lock.waitLock(5000);
        var sheet = _getSheet('TableName');
        var data = sheet.getDataRange().getValues();
        for (var i = 1; i < data.length; i++) {
            if (data[i][0] === id) {
                sheet.deleteRow(i + 1);
                return { success: true };
            }
        }
        return { success: false, message: "Not found" };
    } finally {
        lock.releaseLock();
    }
}
```

#### Pattern 2: Frontend-Backend Communication

```javascript
// Frontend
function callBackendFunction(param1, param2) {
    showLoading(true);
    
    google.script.run
        .withSuccessHandler(function(response) {
            showLoading(false);
            if (response.success) {
                showToast(response.message, 'success');
                // Update UI with response.data
            } else {
                showToast(response.message, 'danger');
            }
        })
        .withFailureHandler(function(error) {
            showLoading(false);
            showToast('เกิดข้อผิดพลาด: ' + error.message, 'danger');
            console.error('Error:', error);
        })
        .backendFunctionName(param1, param2);
}
```

#### Pattern 3: Modal Forms

```javascript
// Show modal
function showItemModal(itemId = null) {
    if (itemId) {
        // Edit mode - load existing data
        google.script.run
            .withSuccessHandler(function(item) {
                document.getElementById('itemId').value = item.id;
                document.getElementById('itemName').value = item.name;
                // ... fill other fields
                new bootstrap.Modal(document.getElementById('itemModal')).show();
            })
            .getItem(itemId);
    } else {
        // Add mode - clear form
        document.getElementById('itemForm').reset();
        new bootstrap.Modal(document.getElementById('itemModal')).show();
    }
}

// Submit modal
function submitItemForm(event) {
    event.preventDefault();
    
    const formData = {
        id: document.getElementById('itemId').value,
        name: document.getElementById('itemName').value,
        // ... other fields
    };
    
    showLoading(true);
    
    const action = formData.id ? 'updateItem' : 'createItem';
    
    google.script.run
        .withSuccessHandler(function(res) {
            showLoading(false);
            if (res.success) {
                showToast(res.message, 'success');
                bootstrap.Modal.getInstance(document.getElementById('itemModal')).hide();
                refreshItemList();
            } else {
                showToast(res.message, 'danger');
            }
        })
        [action](formData);
}
```

---

### Terminal/Command Line Usage

For users using Claude Code terminal, you can use these prompt templates:

```bash
# Adding a new feature
claude "Add a wishlist system to the JTC Drone Delivery website. Include:
- Frontend function to add/remove items from wishlist
- Store in localStorage
- Show count badge in navbar
- Create wishlist page to display saved items"

# Debugging
claude "Debug the processOrder function in Order.js. 
The error message is: [paste error]
Current code: [paste relevant code]"

# Code review
claude "Review this new review system code for security issues:
[paste code]
Focus on: input validation, XSS prevention, admin authorization"

# Optimization
claude "Optimize the getMenuItems function in Inventory.js to improve performance.
Current implementation loads all rows from sheet."

# Adding documentation
claude "Add JSDoc comments to all functions in Coupon.js"
```

---

**Last Updated:** May 2026  
**Version:** 1.0.0  
**Status:** Production Ready 🚀
