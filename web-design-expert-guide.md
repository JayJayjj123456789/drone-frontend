# 🎨 Web Design Expert Guide — การตกแต่งเว็บไซต์แบบมืออาชีพ

> คู่มือฉบับสมบูรณ์สำหรับการออกแบบและตกแต่งเว็บไซต์ระดับ Expert
> รวบรวมหลักการ เทคนิค และแนวทางปฏิบัติที่ดีที่สุด

---

## 📑 สารบัญ

1. [หลักการออกแบบพื้นฐาน](#1-หลักการออกแบบพื้นฐาน-design-fundamentals)
2. [Color Theory ทฤษฎีสี](#2-color-theory-ทฤษฎีสี)
3. [Typography การจัดวางตัวอักษร](#3-typography-การจัดวางตัวอักษร)
4. [Layout & Grid System](#4-layout--grid-system)
5. [CSS Architecture](#5-css-architecture)
6. [Responsive Design](#6-responsive-design)
7. [Animation & Micro-interactions](#7-animation--micro-interactions)
8. [Performance Optimization](#8-performance-optimization)
9. [Accessibility (A11y)](#9-accessibility-a11y)
10. [Design Systems](#10-design-systems)
11. [Tools & Workflow](#11-tools--workflow)
12. [Trends 2025–2026](#12-trends-20252026)

---

## 1. หลักการออกแบบพื้นฐาน (Design Fundamentals)

### 1.1 CRAP Principles

| หลักการ | ความหมาย | การประยุกต์ใช้ |
|----------|-----------|----------------|
| **C**ontrast (ความต่าง) | องค์ประกอบที่แตกต่างกันต้องดูต่างชัดเจน | ใช้สี ขนาด หรือน้ำหนักตัวอักษรที่ต่างกัน |
| **R**epetition (การซ้ำ) | ทำซ้ำรูปแบบการออกแบบอย่างสม่ำเสมอ | สี ฟอนต์ ระยะห่าง ปุ่ม ใช้ในทุกหน้าอย่างเดียวกัน |
| **A**lignment (การจัดวาง) | ทุกองค์ประกอบต้องมีความสัมพันธ์เชิงเส้น | ใช้ Grid อย่างเคร่งครัด ไม่วางอะไรแบบสุ่ม |
| **P**roximity (ความใกล้ชิด) | องค์ประกอบที่เกี่ยวข้องอยู่ใกล้กัน | จัดกลุ่มข้อมูลที่เกี่ยวข้อง เว้นระยะห่างจากกลุ่มอื่น |

### 1.2 Visual Hierarchy (ลำดับชั้นทัศนภาพ)

```
Priority Level:
┌─────────────────────────────────────────────┐
│  Level 1: Hero / CTA  ──→  ใหญ่สุด สดใสที่สุด │
│  Level 2: Headings    ──→  ใหญ่ หนา           │
│  Level 3: Body text   ──→  ขนาดปกติ           │
│  Level 4: Captions    ──→  เล็ก จาง           │
└─────────────────────────────────────────────┘
```

**เทคนิคสร้าง Hierarchy:**
- **ขนาด** — ยิ่งสำคัญยิ่งใหญ่ (H1: 48–72px, H2: 32–48px, Body: 16–18px)
- **น้ำหนัก** — Bold สำหรับสิ่งสำคัญ, Regular/Light สำหรับรอง
- **สี** — สีสด/เข้ม ดึงสายตา > สีอ่อน/จาง รองลงมา
- **ตำแหน่ง** — ด้านบนซ้ายอ่านก่อน (F-pattern / Z-pattern)
- **Negative space** — เว้นพื้นที่ว่างรอบองค์ประกอบสำคัญ

### 1.3 Whitespace (พื้นที่ว่าง)

> "Whitespace is not empty space — it is an active design element"

```css
/* ✅ ดี — ใช้ whitespace อย่างตั้งใจ */
.section {
  padding: 5rem 2rem;
  max-width: 75rem;
  margin: 0 auto;
}

.card-grid {
  display: grid;
  gap: 2rem;          /* ระยะห่างสม่ำเสมอ */
}

/* ❌ แย่ — อัดแน่นเกินไป */
.section {
  padding: 0.5rem;
}
.card-grid {
  gap: 0.25rem;
}
```

---

## 2. Color Theory (ทฤษฎีสี)

### 2.1 Color Models สำหรับ Web

```css
/* HSL — เข้าใจง่าย ปรับง่าย แนะนำที่สุด */
:root {
  --hue-primary: 220;
  --color-primary:       hsl(var(--hue-primary) 80% 55%);
  --color-primary-light: hsl(var(--hue-primary) 80% 70%);
  --color-primary-dark:  hsl(var(--hue-primary) 80% 40%);
  --color-surface:       hsl(var(--hue-primary) 10% 98%);
  --color-text:          hsl(var(--hue-primary) 10% 10%);
}
```

### 2.2 60-30-10 Rule

```
60% → Dominant color  (พื้นหลัง, พื้นผิว)
30% → Secondary color (Sidebar, Card, Section)
10% → Accent color    (CTA, Button, Link, Highlight)
```

```css
:root {
  --color-dominant:   hsl(220 20% 97%);     /* 60% - พื้นหลัง */
  --color-secondary:  hsl(0 0% 100%);       /* 30% - Card */
  --color-accent:     hsl(220 90% 56%);     /* 10% - CTA */
}
```

### 2.3 Color Palette ที่แนะนำ

| ประเภท | ตัวเลข | ใช้สำหรับ |
|--------|--------|-----------|
| Primary | `hsl(220 90% 56%)` | ปุ่มหลัก, Link |
| Secondary | `hsl(280 60% 50%)` | ปุ่มรอง, Badge |
| Success | `hsl(150 70% 40%)` | สำเร็จ, ยืนยัน |
| Warning | `hsl(40 90% 55%)` | เตือน |
| Error | `hsl(0 80% 55%)` | ผิดพลาด |
| Surface | `hsl(220 20% 97%)` | พื้นหลัง |
| Text | `hsl(220 15% 15%)` | ข้อความหลัก |
| Muted | `hsl(220 15% 50%)` | ข้อความรอง |

### 2.4 Dark Mode

```css
:root {
  --color-bg:      hsl(220 20% 97%);
  --color-surface: hsl(0 0% 100%);
  --color-text:    hsl(220 15% 15%);
}

[data-theme="dark"] {
  --color-bg:      hsl(220 20% 8%);
  --color-surface: hsl(220 15% 12%);
  --color-text:    hsl(220 15% 90%);
}

/* ⚡ สำคัญ: อย่าใช้สีดำสนิทสำหรับ Dark mode */
/* ❌ background: #000; */
/* ✅ background: hsl(220 20% 8%); */
```

---

## 3. Typography (การจัดวางตัวอักษร)

### 3.1 Font Pairing

```
Strategy 1: Serif + Sans-serif (นิยมสูงสุด)
├── Heading: "Playfair Display" ตัว serif — ดูหรู มีเอกลักษณ์
└── Body:    "Inter" ตัว sans-serif — อ่านง่ายทุกขนาด

Strategy 2: Sans + Sans (Clean, Modern)
├── Heading: "Poppins" ตัว bold
└── Body:    "Inter" ตัว regular

Strategy 3: Thai + English
├── Heading: "IBM Plex Sans Thai" + "Inter"
└── Body:    "IBM Plex Sans Thai" + "Inter"
```

```html
<!-- Google Fonts — ใช้วิธีนี้เพื่อ Performance -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
```

### 3.2 Type Scale (ใช้ Modular Scale)

```css
:root {
  --font-primary: "Inter", system-ui, sans-serif;

  /* Ratio: 1.25 (Major Third) */
  --text-xs:   clamp(0.64rem, 0.05vw + 0.63rem, 0.67rem);   /* ~10px */
  --text-sm:   clamp(0.8rem, 0.12vw + 0.77rem, 0.85rem);    /* ~13px */
  --text-base: clamp(1rem, 0.18vw + 0.95rem, 1.06rem);      /* ~16px */
  --text-lg:   clamp(1.25rem, 0.28vw + 1.18rem, 1.33rem);   /* ~20px */
  --text-xl:   clamp(1.56rem, 0.43vw + 1.45rem, 1.66rem);   /* ~25px */
  --text-2xl:  clamp(1.95rem, 0.64vw + 1.79rem, 2.08rem);   /* ~31px */
  --text-3xl:  clamp(2.44rem, 0.93vw + 2.21rem, 2.6rem);    /* ~39px */
  --text-4xl:  clamp(3.05rem, 1.32vw + 2.72rem, 3.25rem);   /* ~49px */

  /* Line Heights */
  --leading-tight:   1.15;   /* Headings */
  --leading-normal:  1.5;    /* Body */
  --leading-relaxed: 1.7;    /* Long-form */
}
```

### 3.3 Readability Rules

```css
/* ✅ ความกว้างที่อ่านได้ดีที่สุด: 50-75 ตัวอักษร */
.article {
  max-width: 70ch;          /* ✅ ch unit = ความกว้างของตัวอักษร 0 */
  line-height: 1.7;
  font-size: 1.125rem;
}

/* ✅ ระยะห่างระหว่างย่อหน้า */
p + p {
  margin-top: 1.5em;
}

/* ✅ Letter spacing สำหรับ heading ตัวใหญ่ */
h1, h2 {
  letter-spacing: -0.02em;  /* เบาๆ กระชับ */
}

/* ✅ Text color ไม่ควรเข้มที่สุด */
body {
  color: hsl(220 15% 25%);  /* ไม่ใช่ #000 */
}
```

---

## 4. Layout & Grid System

### 4.1 CSS Grid Layout

```css
/* Modern Dashboard Layout */
.layout {
  display: grid;
  grid-template-columns: 260px 1fr;
  grid-template-rows: 64px 1fr;
  grid-template-areas:
    "sidebar header"
    "sidebar main";
  min-height: 100vh;
}

.header  { grid-area: header; }
.sidebar { grid-area: sidebar; }
.main    { grid-area: main; }

/* Responsive */
@media (max-width: 768px) {
  .layout {
    grid-template-columns: 1fr;
    grid-template-areas:
      "header"
      "main";
  }
}
```

### 4.2 Card Grid อัตโนมัติ

```css
/* Auto-fit cards — ไม่ต้องมี media queries */
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
  gap: 1.5rem;
  padding: 1.5rem;
}
```

### 4.3 Container Queries (เทรนด์ใหม่)

```css
/* Component-level responsive — ไม่ผูกกับ viewport */
.card-container {
  container-type: inline-size;
  container-name: card;
}

.card {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}

@container card (min-width: 400px) {
  .card {
    grid-template-columns: 150px 1fr;
  }
}
```

---

## 5. CSS Architecture

### 5.1 Custom Properties Design Tokens

```css
:root {
  /* ═══ Colors ═══ */
  --color-primary-50:  hsl(220 90% 95%);
  --color-primary-100: hsl(220 90% 90%);
  --color-primary-500: hsl(220 90% 56%);
  --color-primary-700: hsl(220 90% 40%);
  --color-primary-900: hsl(220 90% 20%);

  /* ═══ Spacing (4px base) ═══ */
  --space-1:  0.25rem;   /* 4px */
  --space-2:  0.5rem;    /* 8px */
  --space-3:  0.75rem;   /* 12px */
  --space-4:  1rem;      /* 16px */
  --space-6:  1.5rem;    /* 24px */
  --space-8:  2rem;      /* 32px */
  --space-12: 3rem;      /* 48px */
  --space-16: 4rem;      /* 64px */

  /* ═══ Shadows ═══ */
  --shadow-sm: 0 1px 2px hsl(0 0% 0% / 0.05);
  --shadow-md: 0 4px 6px -1px hsl(0 0% 0% / 0.1),
               0 2px 4px -2px hsl(0 0% 0% / 0.1);
  --shadow-lg: 0 10px 15px -3px hsl(0 0% 0% / 0.1),
               0 4px 6px -4px hsl(0 0% 0% / 0.1);

  /* ═══ Radius ═══ */
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;
  --radius-full: 9999px;

  /* ═══ Transitions ═══ */
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --duration-fast:   150ms;
  --duration-normal: 300ms;
  --duration-slow:   500ms;
}
```

### 5.2 CSS Layers (`@layer`) — จัดการ Specificity

```css
/* กำหนดลำดับชั้นก่อน — ชั้นหลังมี specificity สูงกว่า */
@layer reset, base, components, utilities;

@layer reset {
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; }
}

@layer base {
  body {
    font-family: var(--font-primary);
    color: var(--color-text);
  }
}

@layer components {
  .btn { /* component styles */ }
  .card { /* component styles */ }
}

@layer utilities {
  .flex    { display: flex; }
  .gap-4   { gap: var(--space-4); }
  .mt-8    { margin-top: var(--space-8); }
}
```

> **ทำไมต้องใช้ `@layer`?** ช่วยแก้ปัญหา specificity wars โดยไม่ต้องเพิ่ม `!important` และทำให้โค้ดดูแลรักษาง่ายขึ้นมากในโปรเจกต์ขนาดใหญ่

### 5.3 Utility-First vs Component-Based

```css
/* Component-Based (แนะนำสำหรับโปรเจกต์ขนาดใหญ่) */
.btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  font-weight: 500;
  transition: all var(--duration-fast) var(--ease-out);
  border: 2px solid transparent;
}

.btn--primary {
  background: var(--color-primary-500);
  color: white;
}
.btn--primary:hover {
  background: var(--color-primary-700);
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

.btn--outline {
  border-color: var(--color-primary-500);
  color: var(--color-primary-500);
  background: transparent;
}

/* Utility Classes (สำหรับการปรับเล็กน้อย) */
.flex        { display: flex; }
.gap-4       { gap: var(--space-4); }
.text-center { text-align: center; }
.mt-8        { margin-top: var(--space-8); }
```

---

## 6. Responsive Design

### 6.1 Breakpoints ที่แนะนำ

```css
/* Mobile-first approach */
/* Base styles → Mobile (0px+) */

@media (min-width: 640px)  { /* sm — Large phones */ }
@media (min-width: 768px)  { /* md — Tablets */ }
@media (min-width: 1024px) { /* lg — Laptops */ }
@media (min-width: 1280px) { /* xl — Desktops */ }
@media (min-width: 1536px) { /* 2xl — Large screens */ }
```

### 6.2 Logical Properties

```css
/* ✅ ใช้ Logical Properties แทน physical direction */
/* รองรับ RTL / LTR อัตโนมัติ */

/* แทน margin-left / margin-right */
.element { margin-inline: auto; }

/* แทน padding-top / padding-bottom */
.section { padding-block: var(--space-fluid-lg); }

/* แทน width / height */
.box {
  inline-size: 100%;      /* = width */
  block-size: 200px;      /* = height */
  max-inline-size: 75rem; /* = max-width */
}

/* แทน top / bottom / left / right ใน border */
.card {
  border-block-end: 1px solid var(--color-primary-100); /* bottom border */
  border-inline-start: 4px solid var(--color-primary-500); /* left border */
}
```

### 6.3 Fluid Spacing & Sizing

```css
/* clamp() — สำคัญมาก! ทำให้ขนาดเปลี่ยนอย่างนุ่มนวล */
:root {
  --space-fluid-sm: clamp(0.5rem, 2vw, 1rem);
  --space-fluid-md: clamp(1rem, 4vw, 2rem);
  --space-fluid-lg: clamp(2rem, 8vw, 5rem);
}

.hero {
  padding-block: var(--space-fluid-lg);
}

/* Fluid container */
.container {
  width: min(100% - 2rem, 75rem);
  margin-inline: auto;
}
```

### 6.4 Responsive Images

```html
<!-- Art Direction -->
<picture>
  <source media="(min-width: 1024px)" srcset="hero-large.webp" type="image/webp">
  <source media="(min-width: 768px)" srcset="hero-medium.webp" type="image/webp">
  <img src="hero-small.webp" alt="Drone aerial view" loading="lazy" decoding="async">
</picture>

<!-- ใช้ aspect-ratio เพื่อป้องกัน Layout Shift -->
<img src="photo.webp" alt="" style="aspect-ratio: 16 / 9; width: 100%; object-fit: cover;">
```

---

## 7. Animation & Micro-interactions

### 7.1 Transitions พื้นฐาน

```css
/* Base transition — ใช้ร่วมกับ pseudo-class */
.interactive {
  transition:
    transform 300ms cubic-bezier(0.16, 1, 0.3, 1),
    box-shadow 300ms cubic-bezier(0.16, 1, 0.3, 1),
    background-color 150ms ease;
}

/* Hover lift effect */
.card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 24px -8px hsl(0 0% 0% / 0.15);
}

/* Button press effect */
.btn:active {
  transform: scale(0.97);
}
```

### 7.2 Keyframe Animations

```css
/* Fade In Up — นิยมสูงสุดสำหรับ Reveal on Scroll */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.reveal {
  animation: fadeInUp 600ms var(--ease-out) both;
}

/* Stagger children */
.stagger > * {
  animation: fadeInUp 500ms var(--ease-out) both;
}
.stagger > *:nth-child(1) { animation-delay: 0ms; }
.stagger > *:nth-child(2) { animation-delay: 80ms; }
.stagger > *:nth-child(3) { animation-delay: 160ms; }
.stagger > *:nth-child(4) { animation-delay: 240ms; }
.stagger > *:nth-child(5) { animation-delay: 320ms; }
```

### 7.3 Scroll-triggered Animation (JavaScript)

```javascript
// Scroll-trigger animation ด้วย IntersectionObserver
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target); // animate แค่ครั้งเดียว
      }
    });
  },
  { threshold: 0.1, rootMargin: "0px 0px -50px 0px" }
);

document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
```

### 7.4 หลักการ Animation ที่ดี

```
✅ ทำ:
  • ใช้ transform + opacity (GPU-accelerated)
  • Duration: 150–500ms (ธรรมชาติ ไม่ช้าเกิน)
  • easing: cubic-bezier ที่เป็นธรรมชาติ
  • Animate เพื่อสื่อสาร (focus attention, show state change)

❌ ไม่ควร:
  • ใช้ width/height/top/left (ทำให้ reflow)
  • Duration > 1000ms (รู้สึกช้าและยุ่งยาก)
  • Animate ทุกอย่าง (ทำให้เหนื่อยตา)
  • ไม่มี prefers-reduced-motion
```

```css
/* รองรับผู้ใช้ที่ไม่ต้องการ Animation */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 8. Performance Optimization

### 8.1 Critical CSS

```html
<head>
  <!-- Inline critical CSS สำหรับ above-the-fold content -->
  <style>
    /* Critical styles อยู่ตรงนี้ — ~14KB */
    body { margin: 0; font-family: ...; }
    .hero { ... }
    .nav { ... }
  </style>

  <!-- Non-critical CSS โหลดแบบ async -->
  <link rel="preload" href="styles.css" as="style"
        onload="this.onload=null;this.rel='stylesheet'">
</head>
```

### 8.2 วิธีเขียน CSS ที่เร็ว

```css
/* ✅ GPU-accelerated properties */
.animated {
  transform: translateX(100px);   /* GPU */
  opacity: 0.5;                   /* GPU */
  filter: blur(2px);              /* GPU (แต่ค่อนข้างหนัก) */
}

/* ❌ ทำให้ layout reflow */
.slow {
  width: 200px;     /* ❌ reflow */
  top: 10px;        /* ❌ reflow */
  font-size: 20px;  /* ❌ reflow */
}

/* ✅ Hint ให้ Browser */
.will-animate {
  will-change: transform;        /* ใช้เฉพาะต้องการจริงๆ */
  contain: layout style paint;   /* Scoped rendering */
}

/* ✅ Content Visibility — ยิ่งกว่า lazy load */
.section-below-fold {
  content-visibility: auto;
  contain-intrinsic-size: 0 500px;
}
```

### 8.3 CDN & Protocols

```
Best Practices:
├── ใช้ AVIF > WebP > JPEG (ตามลำดับ quality/size)
├── CDN สำหรับ assets (Cloudflare, AWS CloudFront)
├── HTTP/2 หรือ HTTP/3
├── Brotli compression (ดีกว่า gzip)
└── Cache-Control headers ที่เหมาะสม
```

---

## 9. Accessibility (A11y)

### 9.1 Color Contrast

```
WCAG 2.1 Requirements:
├── Normal text (<18px):      contrast ratio ≥ 4.5:1
├── Large text (≥18px Bold):  contrast ratio ≥ 3:1
└── UI components / Icons:    contrast ratio ≥ 3:1
```

### 9.2 Focus States

```css
/* ✅ อย่าลบ outline โดยไม่มีทางเลือก */
:focus-visible {
  outline: 3px solid var(--color-primary-500);
  outline-offset: 3px;
  border-radius: var(--radius-sm);
}

/* ลบเฉพาะ mouse focus */
:focus:not(:focus-visible) {
  outline: none;
}
```

### 9.3 Semantic HTML

```html
<!-- ✅ ดี -->
<header>
  <nav aria-label="Main navigation">
    <a href="/">Home</a>
  </nav>
</header>
<main>
  <article>
    <h1>Page Title</h1>
    <section aria-labelledby="features">
      <h2 id="features">Features</h2>
    </section>
  </article>
</main>
<footer>
  <p>&copy; 2026 Company</p>
</footer>

<!-- ❌ แย่ -->
<div class="header">
  <div class="nav">
    <div class="link">Home</div>
  </div>
</div>
<div class="content">
  <div class="title">Page Title</div>
</div>
```

---

## 10. Design Systems

### 10.1 Component Anatomy

```
Design System Levels:
├── Foundation
│   ├── Colors (tokens)
│   ├── Typography (scale)
│   ├── Spacing (scale)
│   └── Elevation (shadows)
│
├── Components
│   ├── Atoms: Button, Input, Badge, Avatar
│   ├── Molecules: SearchBar, Card, NavItem
│   ├── Organisms: Header, Sidebar, Footer
│   └── Templates: PageLayout, DashboardLayout
│
└── Patterns
    ├── Loading states
    ├── Error states
    ├── Empty states
    └── Form validation
```

### 10.2 Component Variants Pattern

```css
/* Variants ด้วย data attributes */
.btn {
  --_bg: var(--btn-bg, var(--color-primary-500));
  --_fg: var(--btn-fg, white);

  background: var(--_bg);
  color: var(--_fg);
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  border: 2px solid transparent;
  font-weight: 500;
  transition: all var(--duration-fast) var(--ease-out);
}

[data-variant="outline"] {
  --_bg: transparent;
  --_fg: var(--color-primary-500);
  border-color: var(--color-primary-500);
}

[data-variant="ghost"] {
  --_bg: transparent;
  --_fg: var(--color-primary-500);
}

[data-size="sm"] { padding: var(--space-1) var(--space-2); font-size: 0.875rem; }
[data-size="lg"] { padding: var(--space-3) var(--space-6); font-size: 1.125rem; }
```

---

## 11. Tools & Workflow

### 11.1 Design Tools

| เครื่องมือ | ใช้สำหรับ | ราคา |
|------------|-----------|------|
| **Figma** | UI Design, Design System, Prototype | Free tier |
| **Framer** | Design + Publish website | Freemium |
| **Penpot** | UI Design, Open-source (แทน Adobe XD) | ฟรี (self-host หรือ cloud) |

### 11.2 Development Tools

| เครื่องมือ | ประเภท |
|------------|--------|
| **VS Code** | Editor |
| **DevTools** | Debug, Inspect |
| **Lighthouse** | Performance audit |
| **axe DevTools** | Accessibility testing |
| **PostCSS** | CSS processing |
| **Tailwind CSS** | Utility-first CSS framework |
| **Storybook** | Component development & docs |

### 11.3 แหล่งข้อมูล

```
Inspiration:
├── dribbble.com        — UI Inspiration
├── awwwards.com        — Award-winning sites
├── land-book.com       — Landing page gallery
├── mobbin.design       — Mobile app patterns
└── refero.design       — Screenshot references

Learning:
├── web.dev             — Google (Performance + A11y)
├── css-tricks.com      — CSS articles
├── smashingmagazine.com — Deep articles
└── developer.mozilla.org — CSS Reference
```

---

## 12. Trends 2025–2026

### 12.1 เทรนด์ที่น่าสนใจ

```
🔥 Bento Grid Layout
   ├── Grid ที่จัดเรียงเหมือน Bento box
   ├── Apple ใช้บ่อย
   └── เหมาะกับ Portfolio, Dashboard

🌑 Dark Mode as Default
   ├── ออกแบบ Dark mode ก่อน แล้วค่อยทำ Light
   └── OLED-friendly dark colors

🎭 3D & Spatial Design
   ├── CSS 3D transforms
   ├── Spline, Three.js
   └── Depth & layers

✨ Glassmorphism 2.0
   ├── backdrop-filter: blur()
   ├── Subtle borders (1px rgba white)
   └── Layered depth

📐 Large Typography
   ├── Display text 80px+
   └── text-transform: uppercase; letter-spacing

🤖 AI-Powered Personalization
   ├── Dynamic theming
   └── Content-aware layouts

🎪 Scroll-driven Animations
   ├── CSS animation-timeline: scroll()
   └── View-timeline: --section
```

### 12.2 CSS Features ใหม่ที่น่าสนใจ (2025+)

```css
/* Scroll-driven Animations (ไม่ต้อง JS!) */
.section {
  animation: fade-in linear both;
  animation-timeline: view();
  animation-range: entry 0% entry 100%;
}

/* Anchor Positioning — รองรับแล้วใน Chrome 125+, Firefox 131+
   ยังต้อง fallback สำหรับ Safari */
.tooltip {
  position-anchor: --trigger;
  position: absolute;
  top: anchor(bottom);
  left: anchor(center);
}

/* Subgrid */
.child-grid {
  grid-column: span 3;
  grid-template-columns: subgrid;
}

/* Nesting (native แล้ว) */
.card {
  background: white;
  &:hover {
    background: var(--color-primary-50);
  }
  & .title {
    font-size: 1.25rem;
  }
}

/* @starting-style (Entry animations) */
dialog[open] {
  opacity: 1;
  transform: translateY(0);
}
@starting-style {
  dialog[open] {
    opacity: 0;
    transform: translateY(20px);
  }
}

/* Style Queries (Container queries for properties) */
@container style(--theme: dark) {
  .card {
    background: hsl(220 15% 12%);
    color: white;
  }
}
```

---

## ✅ Expert Checklist

```markdown
ก่อน Launch เว็บไซต์ ต้องตรวจสอบ:
- [ ] Lighthouse Performance ≥ 90
- [ ] Lighthouse Accessibility ≥ 95
- [ ] Color contrast ผ่าน WCAG 2.1 AA
- [ ] Keyboard navigation ใช้งานได้ทั้งหมด
- [ ] Screen reader friendly (ทดสอบกับ NVDA/VoiceOver)
- [ ] Responsive ทุกขนาด Mobile → Desktop
- [ ] Reduced motion support
- [ ] Focus indicators มองเห็นชัด
- [ ] Loading states / Skeleton screens
- [ ] Error states / Empty states
- [ ] 404 page
- [ ] Favicon, OG images, Meta tags
- [ ] Font loading ไม่กะพริบ (font-display: swap)
- [ ] Image optimization (WebP/AVIF, lazy loading)
- [ ] Console ไม่มี errors
- [ ] Console ไม่มี warnings
```

---

## สรุป

> **การออกแบบเว็บไซต์ระดับ Expert** ไม่ใช่แค่ทำให้ "สวย" แต่ต้อง:
>
> 1. **ใช้งานได้** (Usable) — ผู้ใช้ทำสิ่งที่ต้องการได้ง่าย
> 2. **เข้าถึงได้** (Accessible) — ทุกคนใช้งานได้
> 3. **เร็ว** (Performant) — โหลดเร็ว, ตอบสนองไว
> 4. **สม่ำเสมอ** (Consistent) — Design System ที่ชัดเจน
> 5. **มีชีวิต** (Delightful) — Micro-interactions ที่เหมาะสม

---

*อัปเดตล่าสุด: พฤษภาคม 2026*
*จัดทำโดย: OWL — Expert Web Design Reference*
