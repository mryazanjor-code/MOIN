import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon,
  Save,
  Database,
  Download,
  Upload,
  Loader2,
  AlertTriangle,
  CheckCircle,
  HardDrive
} from 'lucide-react';
import { getSettings, updateSettings, createBackup, exportAllData, importAllData } from '../services/api';
import { toast } from 'sonner';

const COMPANY_LOGO = "https://customer-assets.emergentagent.com/job_9444c6aa-077a-4b55-8ad3-dcd668a05f86/artifacts/kmt3talr_4.png";

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    company_name: 'MOIN INTERNATIONAL TRADE',
    company_logo: COMPANY_LOGO,
    currency: 'USD',
    currency_symbol: '$',
    low_stock_alert_threshold: 10,
    auto_backup_enabled: true,
    backup_frequency: 'daily'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await getSettings();
        setSettings(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateSettings(settings);
      toast.success('تم حفظ الإعدادات بنجاح');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleBackup = async () => {
    setBackingUp(true);
    try {
      const result = await createBackup();
      
      // Download the backup
      const blob = new Blob([JSON.stringify(result.backup_data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `moin_backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      toast.success('تم إنشاء النسخة الاحتياطية بنجاح');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBackingUp(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await exportAllData();
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `moin_export_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      toast.success('تم تصدير البيانات بنجاح');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target?.result);
        await importAllData(data);
        toast.success('تم استيراد البيانات بنجاح');
      } catch (error) {
        toast.error('خطأ في قراءة الملف أو استيراد البيانات');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-12 h-12 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="settings-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <SettingsIcon size={32} className="text-yellow-500" />
            الإعدادات
          </h1>
          <p className="text-zinc-400 mt-1">إعدادات النظام والنسخ الاحتياطي</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-gold flex items-center gap-2"
          data-testid="save-settings-btn"
        >
          {saving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
          حفظ الإعدادات
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Company Settings */}
        <div className="stat-card">
          <h2 className="text-lg font-semibold text-white mb-4">معلومات الشركة</h2>
          <div className="space-y-4">
            <div>
              <label className="form-label">اسم الشركة</label>
              <input
                type="text"
                value={settings.company_name}
                onChange={(e) => setSettings({ ...settings, company_name: e.target.value })}
                className="form-input"
              />
            </div>
            <div>
              <label className="form-label">رابط الشعار</label>
              <input
                type="text"
                value={settings.company_logo}
                onChange={(e) => setSettings({ ...settings, company_logo: e.target.value })}
                className="form-input"
              />
            </div>
            {settings.company_logo && (
              <div className="flex justify-center p-4 bg-zinc-800/50 rounded-lg">
                <img src={settings.company_logo} alt="Logo" className="h-20 w-20 object-contain" />
              </div>
            )}
          </div>
        </div>

        {/* System Settings */}
        <div className="stat-card">
          <h2 className="text-lg font-semibold text-white mb-4">إعدادات النظام</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">العملة</label>
                <input
                  type="text"
                  value={settings.currency}
                  className="form-input"
                  disabled
                />
              </div>
              <div>
                <label className="form-label">رمز العملة</label>
                <input
                  type="text"
                  value={settings.currency_symbol}
                  className="form-input"
                  disabled
                />
              </div>
            </div>
            <div>
              <label className="form-label">حد تنبيه انخفاض المخزون</label>
              <input
                type="number"
                value={settings.low_stock_alert_threshold}
                onChange={(e) => setSettings({ ...settings, low_stock_alert_threshold: parseInt(e.target.value) || 10 })}
                className="form-input"
              />
            </div>
            <div className="flex items-center gap-3 bg-zinc-800/50 p-3 rounded-lg">
              <input
                type="checkbox"
                id="auto_backup"
                checked={settings.auto_backup_enabled}
                onChange={(e) => setSettings({ ...settings, auto_backup_enabled: e.target.checked })}
                className="w-4 h-4 rounded border-zinc-600 bg-zinc-800 text-yellow-500 focus:ring-yellow-500"
              />
              <label htmlFor="auto_backup" className="text-zinc-300 text-sm">
                تفعيل النسخ الاحتياطي التلقائي
              </label>
            </div>
          </div>
        </div>

        {/* Backup & Export */}
        <div className="stat-card lg:col-span-2">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Database size={20} className="text-yellow-500" />
            النسخ الاحتياطي وتصدير البيانات
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Backup */}
            <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-green-500/10 rounded-lg">
                  <HardDrive size={24} className="text-green-500" />
                </div>
                <div>
                  <h3 className="text-white font-medium">نسخ احتياطي</h3>
                  <p className="text-zinc-500 text-xs">إنشاء نسخة من جميع البيانات</p>
                </div>
              </div>
              <button
                onClick={handleBackup}
                disabled={backingUp}
                className="w-full btn-outline flex items-center justify-center gap-2"
                data-testid="create-backup-btn"
              >
                {backingUp ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                إنشاء نسخة احتياطية
              </button>
            </div>

            {/* Export */}
            <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-blue-500/10 rounded-lg">
                  <Download size={24} className="text-blue-500" />
                </div>
                <div>
                  <h3 className="text-white font-medium">تصدير البيانات</h3>
                  <p className="text-zinc-500 text-xs">تصدير لملف JSON</p>
                </div>
              </div>
              <button
                onClick={handleExport}
                disabled={exporting}
                className="w-full btn-outline flex items-center justify-center gap-2"
                data-testid="export-data-btn"
              >
                {exporting ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                تصدير البيانات
              </button>
            </div>

            {/* Import */}
            <div className="bg-zinc-800/50 rounded-lg p-4 border border-zinc-700">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-yellow-500/10 rounded-lg">
                  <Upload size={24} className="text-yellow-500" />
                </div>
                <div>
                  <h3 className="text-white font-medium">استيراد البيانات</h3>
                  <p className="text-zinc-500 text-xs">استعادة من ملف JSON</p>
                </div>
              </div>
              <label className="w-full btn-outline flex items-center justify-center gap-2 cursor-pointer">
                <Upload size={18} />
                استيراد البيانات
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="hidden"
                  data-testid="import-data-input"
                />
              </label>
            </div>
          </div>

          {/* Warning */}
          <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg flex items-start gap-3">
            <AlertTriangle size={20} className="text-yellow-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="text-yellow-500 font-medium">تنبيه هام</p>
              <p className="text-zinc-400 mt-1">
                استيراد البيانات سيؤدي إلى استبدال جميع البيانات الحالية. تأكد من إنشاء نسخة احتياطية قبل الاستيراد.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
