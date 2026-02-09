import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  X,
  Loader2,
  UserCog,
  Shield,
  ShieldCheck,
  ShieldX,
  Key,
  Check
} from 'lucide-react';
import { getUsers, createUser, updateUser, deleteUser, resetUserPassword } from '../services/api';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';

const PERMISSIONS = [
  { key: 'customers', label: 'العملاء' },
  { key: 'suppliers', label: 'الموردين' },
  { key: 'employees', label: 'الموظفين' },
  { key: 'sales_reps', label: 'المندوبين' },
  { key: 'products', label: 'المنتجات' },
  { key: 'warehouses', label: 'المستودعات' },
  { key: 'sale_invoices', label: 'فواتير البيع' },
  { key: 'purchase_invoices', label: 'فواتير الشراء' },
  { key: 'expenses', label: 'المصاريف' },
  { key: 'vouchers', label: 'القيود' },
  { key: 'returns', label: 'المرتجعات' },
  { key: 'reports', label: 'التقارير' }
];

const ROLES = [
  { value: 'admin', label: 'مدير النظام', color: 'text-yellow-500' },
  { value: 'manager', label: 'مدير', color: 'text-blue-500' },
  { value: 'accountant', label: 'محاسب', color: 'text-green-500' },
  { value: 'warehouse_manager', label: 'مدير مستودع', color: 'text-purple-500' },
  { value: 'sales_rep', label: 'مندوب مبيعات', color: 'text-orange-500' },
  { value: 'user', label: 'مستخدم', color: 'text-zinc-400' }
];

const UserModal = ({ isOpen, onClose, user, onSave }) => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    full_name: '',
    role: 'user',
    permissions: {},
    is_active: true
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        username: user.username || '',
        password: '',
        full_name: user.full_name || '',
        role: user.role || 'user',
        permissions: user.permissions || {},
        is_active: user.is_active !== false
      });
    } else {
      setFormData({
        username: '',
        password: '',
        full_name: '',
        role: 'user',
        permissions: {},
        is_active: true
      });
    }
  }, [user]);

  const togglePermission = (key) => {
    setFormData({
      ...formData,
      permissions: {
        ...formData.permissions,
        [key]: !formData.permissions[key]
      }
    });
  };

  const selectAllPermissions = () => {
    const allPerms = {};
    PERMISSIONS.forEach(p => allPerms[p.key] = true);
    setFormData({ ...formData, permissions: allPerms });
  };

  const clearAllPermissions = () => {
    setFormData({ ...formData, permissions: {} });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.username.trim() || !formData.full_name.trim()) {
      toast.error('يرجى إدخال اسم المستخدم والاسم الكامل');
      return;
    }
    
    if (!user && !formData.password) {
      toast.error('يرجى إدخال كلمة المرور');
      return;
    }
    
    setLoading(true);
    try {
      const dataToSave = { ...formData };
      if (user && !dataToSave.password) {
        delete dataToSave.password;
      }
      await onSave(dataToSave);
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content max-w-2xl max-h-[95vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header sticky top-0 bg-zinc-900 z-10">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <UserCog size={24} className="text-yellow-500" />
            {user ? 'تعديل المستخدم' : 'إضافة مستخدم جديد'}
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">اسم المستخدم *</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="form-input"
                  placeholder="username"
                  disabled={!!user}
                  data-testid="user-username-input"
                />
              </div>
              <div>
                <label className="form-label">{user ? 'كلمة المرور الجديدة' : 'كلمة المرور *'}</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="form-input"
                  placeholder={user ? 'اتركها فارغة للإبقاء' : 'كلمة المرور'}
                  data-testid="user-password-input"
                />
              </div>
            </div>
            
            <div>
              <label className="form-label">الاسم الكامل *</label>
              <input
                type="text"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                className="form-input"
                placeholder="الاسم الكامل"
                data-testid="user-fullname-input"
              />
            </div>

            {/* Role Selection */}
            <div>
              <label className="form-label">الدور</label>
              <div className="grid grid-cols-3 gap-2">
                {ROLES.map((role) => (
                  <button
                    key={role.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, role: role.value })}
                    className={`p-3 rounded-lg border transition-all text-center ${
                      formData.role === role.value
                        ? 'border-yellow-500 bg-yellow-500/10'
                        : 'border-zinc-700 hover:border-zinc-600'
                    }`}
                  >
                    <span className={`font-medium ${formData.role === role.value ? 'text-yellow-500' : role.color}`}>
                      {role.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Permissions */}
            {formData.role !== 'admin' && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="form-label mb-0">الصلاحيات</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={selectAllPermissions}
                      className="text-xs text-yellow-500 hover:underline"
                    >
                      تحديد الكل
                    </button>
                    <button
                      type="button"
                      onClick={clearAllPermissions}
                      className="text-xs text-zinc-500 hover:underline"
                    >
                      إلغاء الكل
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {PERMISSIONS.map((perm) => (
                    <button
                      key={perm.key}
                      type="button"
                      onClick={() => togglePermission(perm.key)}
                      className={`p-2 rounded-lg border flex items-center gap-2 transition-all ${
                        formData.permissions[perm.key]
                          ? 'border-green-500/50 bg-green-500/10 text-green-500'
                          : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                      }`}
                    >
                      {formData.permissions[perm.key] ? (
                        <ShieldCheck size={16} />
                      ) : (
                        <ShieldX size={16} />
                      )}
                      <span className="text-sm">{perm.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {formData.role === 'admin' && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 flex items-center gap-3">
                <Shield size={24} className="text-yellow-500" />
                <p className="text-yellow-500 text-sm">المدير يمتلك جميع الصلاحيات تلقائياً</p>
              </div>
            )}

            {/* Active Status */}
            <div className="flex items-center gap-3 bg-zinc-800/50 p-3 rounded-lg">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4 rounded border-zinc-600 bg-zinc-800 text-yellow-500 focus:ring-yellow-500"
              />
              <label htmlFor="is_active" className="text-zinc-300 text-sm">
                الحساب نشط
              </label>
            </div>
          </div>
          
          <div className="modal-footer sticky bottom-0 bg-zinc-900">
            <button type="button" onClick={onClose} className="btn-outline">
              إلغاء
            </button>
            <button type="submit" disabled={loading} className="btn-gold flex items-center gap-2">
              {loading && <Loader2 size={18} className="animate-spin" />}
              {user ? 'تحديث' : 'إضافة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, username }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="text-xl font-bold text-white">تأكيد الحذف</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        <div className="modal-body">
          <p className="text-zinc-300">
            هل أنت متأكد من حذف المستخدم <span className="text-yellow-500 font-semibold">{username}</span>؟
          </p>
          <p className="text-zinc-500 text-sm mt-2">هذا الإجراء لا يمكن التراجع عنه.</p>
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="btn-outline">إلغاء</button>
          <button onClick={onConfirm} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md font-medium">
            حذف
          </button>
        </div>
      </div>
    </div>
  );
};

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, user: null });

  const fetchUsers = async () => {
    try {
      const data = await getUsers();
      setUsers(data);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSave = async (formData) => {
    if (selectedUser) {
      await updateUser(selectedUser.id, formData);
      toast.success('تم تحديث المستخدم بنجاح');
    } else {
      await createUser(formData);
      toast.success('تم إضافة المستخدم بنجاح');
    }
    fetchUsers();
  };

  const handleDelete = async () => {
    try {
      await deleteUser(deleteModal.user.id);
      toast.success('تم حذف المستخدم بنجاح');
      fetchUsers();
    } catch (error) {
      toast.error(error.message);
    }
    setDeleteModal({ open: false, user: null });
  };

  const handleResetPassword = async (userId) => {
    try {
      const result = await resetUserPassword(userId);
      toast.success(result.message);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const openEditModal = (user) => {
    setSelectedUser(user);
    setModalOpen(true);
  };

  const openCreateModal = () => {
    setSelectedUser(null);
    setModalOpen(true);
  };

  const getRoleInfo = (role) => {
    return ROLES.find(r => r.value === role) || ROLES[ROLES.length - 1];
  };

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="users-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <UserCog size={32} className="text-yellow-500" />
            إدارة المستخدمين
          </h1>
          <p className="text-zinc-400 mt-1">إضافة وتعديل وحذف المستخدمين وصلاحياتهم</p>
        </div>
        <button
          onClick={openCreateModal}
          className="btn-gold flex items-center gap-2 w-fit"
          data-testid="add-user-btn"
        >
          <Plus size={20} />
          إضافة مستخدم جديد
        </button>
      </div>

      {/* Users Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full flex items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" />
          </div>
        ) : users.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <UserCog size={24} className="text-zinc-500" />
            </div>
            <p className="text-zinc-400">لا يوجد مستخدمين</p>
          </div>
        ) : (
          users.map((user) => {
            const roleInfo = getRoleInfo(user.role);
            const isCurrentUser = user.id === currentUser?.id;
            
            return (
              <div 
                key={user.id}
                className={`stat-card ${!user.is_active ? 'opacity-60' : ''}`}
                data-testid={`user-card-${user.id}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      user.role === 'admin' ? 'bg-yellow-500/20' : 'bg-zinc-800'
                    }`}>
                      {user.role === 'admin' ? (
                        <Shield size={24} className="text-yellow-500" />
                      ) : (
                        <span className="text-xl font-bold text-zinc-400">
                          {user.full_name?.charAt(0) || 'U'}
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">{user.full_name}</h3>
                      <p className="text-zinc-500 text-sm">@{user.username}</p>
                    </div>
                  </div>
                  
                  {!isCurrentUser && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => openEditModal(user)}
                        className="p-2 text-zinc-400 hover:text-yellow-500 transition-colors"
                        data-testid={`edit-user-${user.id}`}
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleResetPassword(user.id)}
                        className="p-2 text-zinc-400 hover:text-blue-500 transition-colors"
                        title="إعادة تعيين كلمة المرور"
                        data-testid={`reset-password-${user.id}`}
                      >
                        <Key size={16} />
                      </button>
                      {user.role !== 'admin' && (
                        <button
                          onClick={() => setDeleteModal({ open: true, user })}
                          className="p-2 text-zinc-400 hover:text-red-500 transition-colors"
                          data-testid={`delete-user-${user.id}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Role Badge */}
                <div className="flex items-center gap-2 mb-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    user.role === 'admin' 
                      ? 'bg-yellow-500/20 text-yellow-500' 
                      : 'bg-zinc-800 text-zinc-300'
                  }`}>
                    {roleInfo.label}
                  </span>
                  {!user.is_active && (
                    <span className="px-2 py-1 rounded-full text-xs bg-red-500/20 text-red-500">
                      معطل
                    </span>
                  )}
                  {isCurrentUser && (
                    <span className="px-2 py-1 rounded-full text-xs bg-green-500/20 text-green-500">
                      أنت
                    </span>
                  )}
                </div>

                {/* Permissions Preview */}
                {user.role !== 'admin' && (
                  <div className="border-t border-zinc-800 pt-3 mt-3">
                    <p className="text-xs text-zinc-500 mb-2">الصلاحيات:</p>
                    <div className="flex flex-wrap gap-1">
                      {Object.entries(user.permissions || {}).filter(([_, v]) => v).map(([key]) => {
                        const perm = PERMISSIONS.find(p => p.key === key);
                        return perm ? (
                          <span key={key} className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 text-xs">
                            {perm.label}
                          </span>
                        ) : null;
                      })}
                      {Object.values(user.permissions || {}).filter(v => v).length === 0 && (
                        <span className="text-zinc-600 text-xs">لا توجد صلاحيات</span>
                      )}
                    </div>
                  </div>
                )}

                {user.role === 'admin' && (
                  <div className="border-t border-zinc-800 pt-3 mt-3">
                    <p className="text-xs text-yellow-500 flex items-center gap-1">
                      <ShieldCheck size={14} />
                      جميع الصلاحيات
                    </p>
                  </div>
                )}

                {/* Created Date */}
                <div className="text-xs text-zinc-600 mt-3">
                  تاريخ الإنشاء: {new Date(user.created_at).toLocaleDateString('ar-SA')}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modals */}
      <UserModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        user={selectedUser}
        onSave={handleSave}
      />

      <DeleteConfirmModal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, user: null })}
        onConfirm={handleDelete}
        username={deleteModal.user?.username}
      />
    </div>
  );
}
