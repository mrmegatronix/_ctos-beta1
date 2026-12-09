import React, { useState } from 'react';
import { TeamMember, StaffRole, AccessLevel, isMasterAdmin, isAdminOrAbove } from '../types';
import { 
  RiVipCrownLine, RiShieldLine, RiGroupLine, 
  RiAddLine, RiEditLine, RiDeleteBinLine, RiCloseLine, RiCheckLine 
} from '@remixicon/react';

interface StaffDirectoryProps {
  staff: TeamMember[];
  onSaveStaff?: (member: TeamMember) => Promise<void> | void;
  onDeleteStaff?: (id: string) => Promise<void> | void;
  currentUser?: TeamMember | null;
}

const ROLES: { role: StaffRole; accessLevel: AccessLevel; label: string; description: string }[] = [
  { 
    role: 'Master Admin', 
    accessLevel: 'master-admin', 
    label: 'Master Admin (Creator)', 
    description: 'Full root privileges, system settings, database control & role appointment' 
  },
  { 
    role: 'Duty Manager', 
    accessLevel: 'admin', 
    label: 'Duty Manager (Admin)', 
    description: 'Manages FOH/BOH, rosters, data import, financial data & confidential records' 
  },
  { 
    role: 'Front of House', 
    accessLevel: 'standard', 
    label: 'Front of House (Staff)', 
    description: 'Timeclock, POS terminal, menus, TV guide, incident & maintenance logs' 
  },
  { 
    role: 'Head Chef', 
    accessLevel: 'admin', 
    label: 'Head Chef (Kitchen Admin)', 
    description: 'Kitchen management, recipes, stock ordering & BOH operations' 
  },
  { 
    role: 'Chef', 
    accessLevel: 'standard', 
    label: 'Chef (Kitchen Staff)', 
    description: 'Kitchen hub, recipe books, prep lists & maintenance' 
  },
  { 
    role: 'Kitchen Hand', 
    accessLevel: 'standard', 
    label: 'Kitchen Hand (Staff)', 
    description: 'Kitchen operations, timeclock & task logs' 
  }
];

const COLORS = ['#10B981', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899', '#F43F5E', '#F59E0B', '#14B8A6'];

const StaffDirectory: React.FC<StaffDirectoryProps> = ({ 
  staff, 
  onSaveStaff, 
  onDeleteStaff, 
  currentUser 
}) => {
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');

  const isUserMaster = isMasterAdmin(currentUser);
  const isUserAdmin = isAdminOrAbove(currentUser);

  const handleAddNew = () => {
    const newMember: TeamMember = {
      id: `staff-${Date.now()}`,
      name: '',
      role: 'Front of House',
      accessLevel: 'standard',
      pinCode: `${Math.floor(1000 + Math.random() * 9000)}`,
      avatar: '',
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      visible: true,
      email: '',
      phone: '',
      address: ''
    };
    setEditingMember(newMember);
    setIsNew(true);
  };

  const handleEdit = (member: TeamMember) => {
    setEditingMember({ ...member });
    setIsNew(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember || !editingMember.name.trim()) return;

    // Determine access level based on selected role
    const matchedRole = ROLES.find(r => r.role === editingMember.role);
    const finalMember: TeamMember = {
      ...editingMember,
      accessLevel: matchedRole?.accessLevel || editingMember.accessLevel || 'standard'
    };

    if (onSaveStaff) {
      await onSaveStaff(finalMember);
    }
    setEditingMember(null);
    setIsNew(false);
  };

  const handleDelete = async (member: TeamMember) => {
    if (isMasterAdmin(member)) {
      alert('Master Admin root account cannot be deleted.');
      return;
    }
    if (confirm(`Are you sure you want to remove ${member.name} from the staff directory?`)) {
      if (onDeleteStaff) {
        await onDeleteStaff(member.id);
      }
    }
  };

  const filteredStaff = staff.filter(m => {
    const matchesSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (m.email && m.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          (m.role && m.role.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesRole = filterRole === 'all' || 
      (filterRole === 'master' && isMasterAdmin(m)) ||
      (filterRole === 'admin' && m.accessLevel === 'admin') ||
      (filterRole === 'standard' && (m.accessLevel === 'standard' || !m.accessLevel));
    return matchesSearch && matchesRole;
  });

  return (
    <div className="flex-1 p-6 md:p-8 overflow-auto custom-scrollbar bg-background text-foreground">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <h2 className="text-2xl font-black text-foreground tracking-tight">Staff & Access Directory</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-primary/15 text-primary">
              {staff.length} Active Accounts
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Manage team members, 4-digit PIN credentials, and RBAC privilege levels.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {isUserAdmin && (
            <button 
              onClick={handleAddNew}
              className="flex items-center space-x-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-bold shadow-lg transition-all hover:scale-105 active:scale-95"
            >
              <RiAddLine className="w-4 h-4" />
              <span>Add Staff Member</span>
            </button>
          )}
        </div>
      </div>

      {/* Role Hierarchy Legend & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start space-x-3">
          <div className="p-2 bg-amber-500 text-slate-950 rounded-xl">
            <RiVipCrownLine className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-black text-amber-500">Master Admin</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Root privileges, settings, permissions & database controls. Permanent owner.
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20 flex items-start space-x-3">
          <div className="p-2 bg-primary text-primary-foreground rounded-xl">
            <RiShieldLine className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-black text-primary">Duty Managers (Admin)</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Rosters, timesheet sign-offs, data imports, confidential & financial reports.
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-muted/50 border border-border flex items-start space-x-3">
          <div className="p-2 bg-muted text-foreground rounded-xl">
            <RiGroupLine className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-black text-foreground">Front / Back of House</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Timeclock punch, POS terminal, menus, recipes, stocktakes & task logs.
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="mb-6 flex flex-col md:flex-row gap-3">
        <input 
          type="text"
          placeholder="Search staff by name, role, email..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="flex-1 px-4 py-2.5 rounded-xl border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <div className="flex space-x-2">
          {['all', 'master', 'admin', 'standard'].map(filter => (
            <button
              key={filter}
              onClick={() => setFilterRole(filter)}
              className={`px-3 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
                filterRole === filter
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-card border border-border text-muted-foreground hover:bg-muted'
              }`}
            >
              {filter === 'all' ? 'All Roles' : filter}
            </button>
          ))}
        </div>
      </div>

      {/* Staff Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredStaff.map(member => {
          const isMaster = isMasterAdmin(member);
          const isAdmin = member.accessLevel === 'admin' || member.role === 'Duty Manager' || member.role === 'Admin';
          
          return (
            <div 
              key={member.id} 
              className={`bg-card text-card-foreground backdrop-blur-xl rounded-2xl border transition-all duration-200 p-5 flex flex-col justify-between shadow-sm hover:shadow-md relative overflow-hidden ${
                isMaster 
                  ? 'border-amber-400/60 ring-1 ring-amber-400/30' 
                  : isAdmin 
                    ? 'border-primary/40' 
                    : 'border-border'
              }`}
            >
              {/* Header Ribbon for Master Admin */}
              {isMaster && (
                <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-amber-400 text-slate-950 text-[10px] font-black uppercase px-3 py-0.5 rounded-bl-xl shadow-sm flex items-center space-x-1">
                  <RiVipCrownLine className="w-3 h-3" />
                  <span>Master Root</span>
                </div>
              )}

              <div>
                <div className="flex items-center space-x-3 mb-4">
                  <div className="relative">
                    <img 
                      src={member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=random`} 
                      className={`w-13 h-13 rounded-2xl border-2 object-cover ${
                        isMaster ? 'border-amber-500 shadow-md shadow-amber-500/20' : 'border-border'
                      }`}
                      alt={member.name} 
                    />
                    <div 
                      className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-card"
                      style={{ backgroundColor: member.color || '#6366F1' }}
                    />
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-foreground flex items-center space-x-1.5">
                      <span>{member.name}</span>
                    </h3>
                    <div className="flex items-center space-x-1.5 mt-0.5">
                      <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[11px] font-black ${
                        isMaster 
                          ? 'bg-amber-500/15 text-amber-400' 
                          : isAdmin
                            ? 'bg-primary/15 text-primary'
                            : 'bg-muted text-muted-foreground'
                      }`}>
                        {isMaster ? <RiVipCrownLine className="w-3 h-3" /> : isAdmin ? <RiShieldLine className="w-3 h-3" /> : <RiGroupLine className="w-3 h-3" />}
                        <span>{member.role || 'Staff'}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Info List */}
                <div className="space-y-2 text-xs text-muted-foreground bg-muted/40 p-3 rounded-xl border border-border">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">PIN Code:</span>
                    <span className="font-mono font-bold text-foreground bg-card px-2 py-0.5 rounded border border-border tracking-widest">
                      ••••
                    </span>
                  </div>
                  <div className="flex items-center justify-between truncate">
                    <span className="text-muted-foreground">Email:</span>
                    <span className="font-medium text-foreground truncate ml-2">
                      {member.email || 'None'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Phone:</span>
                    <span className="font-medium text-foreground font-mono">
                      {member.phone || 'None'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Birthday:</span>
                    <span className="font-medium text-foreground">
                      {member.birthday
                        ? (() => {
                            const [mm, dd] = member.birthday.split('-').map(Number);
                            return new Date(2000, (mm || 1) - 1, dd || 1).toLocaleDateString('en-NZ', { day: 'numeric', month: 'long' });
                          })()
                        : 'None'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between gap-2">
                <button
                  onClick={() => handleEdit(member)}
                  className="flex-1 py-1.5 px-3 bg-muted hover:bg-primary/15 text-foreground hover:text-primary rounded-lg text-xs font-bold transition-colors flex items-center justify-center space-x-1.5"
                >
                  <RiEditLine className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>

                {isUserMaster && !isMaster && (
                  <button
                    onClick={() => handleDelete(member)}
                    className="p-1.5 text-rose-500 hover:bg-rose-500/15 rounded-lg transition-colors"
                    title="Remove Staff"
                  >
                    <RiDeleteBinLine className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit / Add Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-card text-card-foreground border border-border w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 bg-muted/50 text-foreground flex justify-between items-center border-b border-border">
              <div className="flex items-center space-x-2">
                <RiShieldLine className="w-5 h-5 text-primary" />
                <h3 className="text-lg font-black">{isNew ? 'Add Team Member' : `Edit ${editingMember.name}`}</h3>
              </div>
              <button 
                onClick={() => setEditingMember(null)}
                className="p-1.5 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted"
              >
                <RiCloseLine className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto custom-scrollbar">
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <input 
                  type="text" 
                  required
                  value={editingMember.name} 
                  onChange={e => setEditingMember({ ...editingMember, name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary"
                  placeholder="e.g. Robert Smith"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                    Role & Access Level
                  </label>
                  <select 
                    value={editingMember.role}
                    disabled={!isUserMaster && isMasterAdmin(editingMember)}
                    onChange={e => {
                      const selectedRole = e.target.value as StaffRole;
                      const roleConfig = ROLES.find(r => r.role === selectedRole);
                      setEditingMember({ 
                        ...editingMember, 
                        role: selectedRole,
                        accessLevel: roleConfig?.accessLevel || 'standard'
                      });
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary"
                  >
                    {ROLES.map(r => (
                      <option 
                        key={r.role} 
                        value={r.role}
                        disabled={r.role === 'Master Admin' && !isUserMaster}
                      >
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                    4-Digit PIN Code
                  </label>
                  <input 
                    type="text" 
                    maxLength={4}
                    required
                    value={editingMember.pinCode} 
                    onChange={e => setEditingMember({ ...editingMember, pinCode: e.target.value.replace(/\D/g, '') })}
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm font-mono font-bold focus:ring-2 focus:ring-primary tracking-widest text-center"
                    placeholder="1234"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <input 
                  type="email" 
                  value={editingMember.email || ''} 
                  onChange={e => setEditingMember({ ...editingMember, email: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary"
                  placeholder="name@coasterstavern.co.nz"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                    Contact Phone
                  </label>
                  <input 
                    type="text" 
                    value={editingMember.phone || ''} 
                    onChange={e => setEditingMember({ ...editingMember, phone: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary"
                    placeholder="(03) 352 0210"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                    Color Tag
                  </label>
                  <div className="flex items-center space-x-2 pt-1">
                    {COLORS.map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setEditingMember({ ...editingMember, color: c })}
                        className={`w-6 h-6 rounded-full transition-transform ${editingMember.color === c ? 'scale-125 ring-2 ring-primary' : 'opacity-70 hover:opacity-100'}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold text-muted-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-sm font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg transition-all flex items-center space-x-2"
                >
                  <RiCheckLine className="w-4 h-4" />
                  <span>Save Profile</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffDirectory;