import React, { useState, useEffect } from 'react';
import { 
  Activity as ActivityIcon,
  Search,
  Calendar,
  User,
  Filter
} from 'lucide-react';
import { getActivityLogs, getUsers } from '../services/api';
import { toast } from 'sonner';

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    user_id: '',
    action: '',
    from_date: '',
    to_date: ''
  });

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const data = await getActivityLogs(filters);
      setLogs(data);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const data = await getUsers();
      setUsers(data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [filters]);

  const getActionColor = (action) => {
    if (action.includes('حذف')) return 'text-red-500';
    if (action.includes('إضافة') || action.includes('إنشاء')) return 'text-green-500';
    if (action.includes('تحديث') || action.includes('تعديل')) return 'text-yellow-500';
    if (action.includes('دخول')) return 'text-blue-500';
    return 'text-zinc-400';
  };

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="activity-logs-page">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <ActivityIcon size={32} className="text-yellow-500" />
          سجل النشاط
        </h1>
        <p className="text-zinc-400 mt-1">تتبع جميع الأنشطة والعمليات في النظام</p>
      </div>

      {/* Filters */}
      <div className="stat-card">
        <div className="flex items-center gap-2 mb-4">
          <Filter size={20} className="text-zinc-500" />
          <span className="text-zinc-400">فلترة النتائج</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="form-label">المستخدم</label>
            <select
              value={filters.user_id}
              onChange={(e) => setFilters({ ...filters, user_id: e.target.value })}
              className="form-input"
            >
              <option value="">جميع المستخدمين</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>{user.full_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">نوع العملية</label>
            <input
              type="text"
              value={filters.action}
              onChange={(e) => setFilters({ ...filters, action: e.target.value })}
              className="form-input"
              placeholder="مثال: إضافة، حذف..."
            />
          </div>
          <div>
            <label className="form-label">من تاريخ</label>
            <input
              type="date"
              value={filters.from_date}
              onChange={(e) => setFilters({ ...filters, from_date: e.target.value })}
              className="form-input"
            />
          </div>
          <div>
            <label className="form-label">إلى تاريخ</label>
            <input
              type="date"
              value={filters.to_date}
              onChange={(e) => setFilters({ ...filters, to_date: e.target.value })}
              className="form-input"
            />
          </div>
        </div>
      </div>

      {/* Logs List */}
      <div className="stat-card overflow-hidden p-0">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <ActivityIcon size={24} className="text-zinc-500" />
            </div>
            <p className="text-zinc-400">لا توجد سجلات</p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-800">
            {logs.map((log, index) => (
              <div key={index} className="p-4 hover:bg-zinc-800/30 transition-colors">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center flex-shrink-0">
                    <User size={18} className="text-zinc-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-white font-medium">{log.username}</span>
                      <span className={`font-medium ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </div>
                    <p className="text-zinc-400 text-sm">{log.details}</p>
                    {log.entity_type && (
                      <span className="inline-block mt-1 px-2 py-0.5 bg-zinc-800 rounded text-xs text-zinc-500">
                        {log.entity_type}
                      </span>
                    )}
                  </div>
                  <div className="text-left flex-shrink-0">
                    <p className="text-zinc-500 text-sm">
                      {new Date(log.timestamp).toLocaleDateString('ar-SA')}
                    </p>
                    <p className="text-zinc-600 text-xs">
                      {new Date(log.timestamp).toLocaleTimeString('ar-SA')}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Count */}
      <div className="text-zinc-500 text-sm">
        إجمالي السجلات: <span className="text-yellow-500 font-semibold">{logs.length}</span>
      </div>
    </div>
  );
}
