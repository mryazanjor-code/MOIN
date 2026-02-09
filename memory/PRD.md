# MOIN International Trade - ERP System
## Product Requirements Document

### Original Problem Statement
نظام ERP عربي كامل للتجارة الدولية - MOIN International Trade

### Architecture
- **Frontend**: React.js with Tailwind CSS (RTL Arabic interface)
- **Backend**: FastAPI with Python
- **Database**: MongoDB
- **Authentication**: JWT-based

### User Personas
1. **مدير النظام (Admin)**: وصول كامل لجميع الوحدات
2. **المحاسب**: إدارة الفواتير والمصاريف والقيود
3. **مدير المبيعات**: متابعة المندوبين والفواتير

### Core Requirements (Static)
1. إدارة العملاء والموردين
2. إدارة المنتجات والمخزون
3. فواتير البيع والشراء
4. قيود القبض والصرف
5. إدارة المصاريف
6. إدارة المرتجعات
7. التقارير والإحصائيات
8. دعم اللغة العربية RTL

---

## What's Been Implemented

### Session 1 (Feb 9, 2026) - Initial Build
- ✅ نظام تسجيل الدخول JWT
- ✅ لوحة تحكم شاملة
- ✅ إدارة العملاء
- ✅ إدارة الموردين
- ✅ إدارة الموظفين
- ✅ إدارة المندوبين
- ✅ إدارة المنتجات
- ✅ إدارة المستودعات
- ✅ فواتير البيع
- ✅ فواتير الشراء
- ✅ المصاريف
- ✅ قيود القبض والصرف
- ✅ المرتجعات
- ✅ التقارير
- ✅ واجهة عربية RTL

### Session 2 (Feb 9, 2026) - Date & Print Features
- ✅ إضافة حقل التاريخ في جميع نماذج الإدخال:
  - العملاء (entry_date)
  - الموردين (entry_date)
  - المندوبين (entry_date)
  - فواتير البيع (invoice_date)
  - فواتير الشراء (invoice_date)
  - المرتجعات (return_date)
- ✅ إضافة زر الطباعة في جميع الصفحات:
  - العملاء
  - الموردين
  - الموظفين
  - المندوبين
  - المنتجات
  - المصاريف
  - قيود القبض والصرف
  - فواتير الشراء
  - المرتجعات
- ✅ إضافة فلاتر التاريخ في:
  - فواتير الشراء
  - المرتجعات

---

## Prioritized Backlog

### P0 (Critical) - Completed ✅
- جميع الميزات الأساسية تم تنفيذها

### P1 (High Priority)
- مراجعة وإكمال صفحات البرنامج الغير مكتملة
- إضافة تصدير Excel/PDF للتقارير
- نظام التنبيهات والإشعارات

### P2 (Medium Priority)
- تقارير متقدمة (أرباح، مبيعات بالفترة)
- نظام الصلاحيات المتقدم
- تكامل مع الدفع الإلكتروني

### P3 (Low Priority)
- تطبيق موبايل
- تكامل مع API خارجية
- دعم لغات إضافية

---

## Next Tasks
1. مراجعة جميع الصفحات والتأكد من اكتمالها
2. اختبار جميع تدفقات العمل
3. تحسين UX للنماذج
4. إضافة رسائل تأكيد وتحقق

---

## Login Credentials
- **Username**: admin
- **Password**: admin123
