# MOIN International Trade - ERP System
## Product Requirements Document

### Project Overview
نظام محاسبة ومستودعات متكامل لشركة MOIN INTERNATIONAL TRADE لتوزيع المواد الغذائية.

### Original Problem Statement
برنامج محاسبة ومستودعات لشركة توزيع مواد غذائية يتضمن:
- قاعدة بيانات رئيسية شاملة (عملاء، موردين، موظفين، منتجات، مستودعات، فواتير)
- نظام صلاحيات متعدد المستخدمين
- تقارير مفصلة قابلة للتصدير والطباعة
- واجهة عربية RTL بالكامل
- العملة: دولار أمريكي فقط

### User Personas
1. **مدير النظام (Admin)**: صلاحيات كاملة، إدارة المستخدمين، الإعدادات
2. **المحاسب**: فواتير، قيود، تقارير مالية
3. **مدير المستودع**: إدارة المخزون، نقل البضائع
4. **مندوب المبيعات**: فواتير البيع، العملاء

### Core Requirements (Static)
- [x] نظام تسجيل دخول آمن مع JWT
- [x] لوحة تحكم مع إحصائيات
- [x] إدارة العملاء (CRUD)
- [x] إدارة الموردين (CRUD)
- [x] إدارة الموظفين (CRUD)
- [x] إدارة المندوبين مع نسب العمولة
- [x] إدارة المنتجات مع الباركود
- [x] إدارة المستودعات + مستودع التالف
- [x] فواتير البيع الذكية
- [x] فواتير الشراء
- [x] المصاريف (فئات رئيسية وفرعية)
- [x] قيود القبض والصرف
- [x] المرتجعات
- [x] تقارير شاملة

### What's Been Implemented

#### Feb 8, 2026 Updates:
- ✅ إضافة عمود "تاريخ الإضافة" لصفحة العملاء
- ✅ إضافة عمود "تاريخ الإضافة" لصفحة الموردين
- ✅ إضافة عمود "تاريخ الإضافة" لصفحة المندوبين
- ✅ إضافة عمود "تاريخ الإضافة" لصفحة الموظفين
- ✅ التاريخ يظهر بالتنسيق العربي (ar-SA) مع أيقونة تقويم

#### Previous Implementations:
- ✅ نظام مصادقة JWT كامل
- ✅ جميع CRUD APIs للكيانات
- ✅ نظام صلاحيات متعدد المستويات
- ✅ تسجيل النشاطات (Activity Logs)
- ✅ ترقيم ذكي للفواتير
- ✅ تنبيهات انخفاض المخزون
- ✅ نقل المخزون بين المستودعات
- ✅ تصدير/استيراد البيانات
- ✅ النسخ الاحتياطي
- ✅ تقارير (مبيعات، مشتريات، مصاريف، أرباح/خسائر، مخزون، مندوبين)
- ✅ حقل "الكمية المبدئية" للمنتجات الجديدة
- ✅ عرض محتويات المستودع
- ✅ طباعة جرد المستودع

### Prioritized Backlog

#### P0 (Critical) - Completed ✅
- جميع الميزات الأساسية تم تنفيذها
- حقل التاريخ في جميع الأقسام ✅

#### P1 (High Priority) - Next Phase
- [ ] تحسين تقارير PDF مع تصميم احترافي
- [ ] رسوم بيانية تفاعلية في لوحة التحكم
- [ ] تصدير Excel حقيقي (XLSX format)
- [ ] سجل نشاط المستخدمين (صفحة مخصصة للمدير)
- [ ] تنبيهات انخفاض المخزون (إشعارات)

#### P2 (Medium Priority)
- [ ] إشعارات البريد الإلكتروني
- [ ] تطبيق موبايل PWA
- [ ] باركود QR للفواتير
- [ ] دعم الباركود للإدخال (ماسح ضوئي)
- [ ] النسخ الاحتياطي التلقائي اليومي

### Technical Architecture
- **Backend**: FastAPI, MongoDB, JWT Auth
- **Frontend**: React, Tailwind CSS, Shadcn/UI
- **Database**: MongoDB Atlas
- **Deployment**: Emergent Platform

### Admin Credentials
- **Username**: admin
- **Password**: admin123

### API Base URL
https://moin-erp-arabic.preview.emergentagent.com/api

### Pages Implemented
1. LoginPage.js - تسجيل الدخول
2. DashboardPage.js - لوحة التحكم
3. CustomersPage.js - العملاء ✅ (مع عمود التاريخ)
4. SuppliersPage.js - الموردين ✅ (مع عمود التاريخ)
5. EmployeesPage.js - الموظفين ✅ (مع عمود التاريخ)
6. SalesRepsPage.js - المندوبين ✅ (مع عمود التاريخ)
7. ProductsPage.js - المنتجات ✅ (مع عمود التاريخ)
8. WarehousesPage.js - المستودعات ✅ (مع التاريخ + عرض المحتويات + طباعة الجرد)
9. SaleInvoicesPage.js - فواتير البيع
10. PurchaseInvoicesPage.js - فواتير الشراء
11. ExpensesPage.js - المصاريف
12. VouchersPage.js - قيود القبض والصرف
13. ReturnsPage.js - المرتجعات
14. ReportsPage.js - التقارير
15. UsersPage.js - إدارة المستخدمين
16. SettingsPage.js - الإعدادات
17. ActivityLogsPage.js - سجل النشاطات

### Test Results
- Test Iteration 2 (Feb 8, 2026): 100% Success Rate
- All date columns verified on all pages
- Arabic date format (ar-SA) working correctly
