import React, { useState } from 'react';
import { Supplier } from '../types';
import { generateId } from '../utils';
import {
  RiMailLine,
  RiPhoneLine,
  RiMapPinLine,
  RiGlobalLine,
  RiBuilding2Line,
  RiAddLine,
  RiDeleteBinLine,
  RiEditLine,
  RiSearchLine,
  RiCloseLine,
  RiExternalLinkLine,
  RiGroupLine
} from '@remixicon/react';
import { fetchGoogleContacts } from '../services/googleService';

interface SuppliersViewProps {
  suppliers: Supplier[];
  onSave: (item: Supplier) => void;
  onDelete?: (id: string) => void;
}

const SuppliersView: React.FC<SuppliersViewProps> = ({ suppliers, onSave, onDelete }) => {
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  const [formData, setFormData] = useState<Partial<Supplier>>({
    name: '',
    contactPerson: '',
    email: '',
    phone: '',
    category: 'Food & Produce',
    address: '',
    website: ''
  });

    const allCategories = ['All', ...Array.from(new Set(suppliers.map(s => s.category)))].filter(Boolean);
  const categories = allCategories.length > 1 ? allCategories : ['All', 'Suppliers', 'Tradies / Technicians', 'Services / Proxies', 'Neighbourhood'];

  const handleOpenAdd = () => {
    setEditingSupplier(null);
    setFormData({
      name: '',
      contactPerson: '',
      email: '',
      phone: '',
      category: 'Food & Produce',
      address: '',
      website: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (sup: Supplier) => {
    setEditingSupplier(sup);
    setFormData({
      name: sup.name,
      contactPerson: sup.contactPerson,
      email: sup.email,
      phone: sup.phone,
      category: sup.category,
      address: sup.address,
      website: sup.website || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) return;

    const itemToSave: Supplier = {
      id: editingSupplier ? editingSupplier.id : `sup-${generateId()}`,
      name: formData.name.trim(),
      contactPerson: formData.contactPerson?.trim() || '',
      email: formData.email?.trim() || '',
      phone: formData.phone?.trim() || '',
      category: formData.category?.trim() || 'General',
      address: formData.address?.trim() || '',
      website: formData.website?.trim() || undefined
    };

    onSave(itemToSave);
    setIsModalOpen(false);
  };

  const handleSyncContacts = async () => {
    setIsSyncing(true);
    try {
      const contacts = await fetchGoogleContacts();
      let importedCount = 0;
      
      contacts.forEach((c: any) => {
        const name = c.names?.[0]?.displayName;
        const email = c.emailAddresses?.[0]?.value;
        const phone = c.phoneNumbers?.[0]?.value;
        
        if (name) {
          // Check if already exists
          if (!suppliers.find(s => s.name === name || s.email === email)) {
            onSave({
              id: 'sup-' + generateId(),
              name: name,
              contactPerson: name,
              email: email || '',
              phone: phone || '',
              category: 'Other',
              address: '',
              website: ''
            });
            importedCount++;
          }
        }
      });
      
      alert(`Imported ${importedCount} new suppliers from Google Contacts.`);
    } catch (err) {
      console.error(err);
      alert('Failed to sync contacts. Ensure you are connected to Google.');
    } finally {
      setIsSyncing(false);
    }
  };

  const filteredSuppliers = suppliers.filter(s => {
    const matchesCat = filterCategory === 'All' || s.category === filterCategory;
    const matchesSearch =
      searchQuery === '' ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.contactPerson.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.address.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="flex h-full flex-col p-6 space-y-6 bg-background text-foreground overflow-y-auto relative custom-scrollbar">
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 blur-[100px] rounded-full mix-blend-screen z-0 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-500/10 blur-[100px] rounded-full mix-blend-screen z-0 pointer-events-none"></div>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <h2 className="text-2xl font-bold text-foreground flex items-center">
              <RiBuilding2Line className="w-7 h-7 mr-3 text-primary" />
              Suppliers & Vendor Directory
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/15 text-primary">
              {filteredSuppliers.length} Vendors Active
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Maintain contact directory, delivery addresses, and ordering portals for all venue vendors.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5 shadow-lg"
        >
          <RiAddLine className="w-4 h-4" />
          <span>Add Supplier</span>
        </button>
      </div>

      {/* Filter and Search */}
      <div className="bg-card text-card-foreground border border-border rounded-2xl p-4 mb-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-4 w-full">
          <div className="relative flex-1">
            <RiSearchLine className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search vendor name, contact, address..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-background text-foreground border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <button 
            onClick={handleSyncContacts}
            disabled={isSyncing}
            className="flex items-center justify-center space-x-2 px-4 py-2 bg-blue-500/15 text-blue-400 text-xs font-bold rounded-xl hover:bg-blue-500/25 transition-colors disabled:opacity-50"
          >
            <RiGroupLine className={`w-4 h-4 ${isSyncing ? 'animate-pulse' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Sync Contacts'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                filterCategory === cat
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Supplier Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSuppliers.map(supplier => (
          <div
            key={supplier.id}
            className="bg-card text-card-foreground border border-border rounded-3xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-2xl bg-primary/15 text-primary border border-primary/20">
                  <RiBuilding2Line className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-muted text-muted-foreground">
                  {supplier.category}
                </span>
              </div>

              <h3 className="text-lg font-black text-foreground mb-1">{supplier.name}</h3>
              <p className="text-xs text-muted-foreground mb-4">
                Representative:{' '}
                <span className="font-bold text-foreground">{supplier.contactPerson || 'N/A'}</span>
              </p>

              <div className="space-y-2.5">
                {supplier.email && (
                  <a
                    href={`mailto:${supplier.email}`}
                    className="flex items-center text-xs text-foreground bg-muted/60 p-2.5 rounded-xl border border-border hover:text-primary transition-colors"
                  >
                    <RiMailLine className="w-3.5 h-3.5 mr-2.5 text-muted-foreground flex-shrink-0" />
                    <span className="truncate">{supplier.email}</span>
                  </a>
                )}

                {supplier.phone && (
                  <a
                    href={`tel:${supplier.phone}`}
                    className="flex items-center text-xs text-foreground bg-muted/60 p-2.5 rounded-xl border border-border hover:text-primary transition-colors"
                  >
                    <RiPhoneLine className="w-3.5 h-3.5 mr-2.5 text-muted-foreground flex-shrink-0" />
                    <span>{supplier.phone}</span>
                  </a>
                )}

                {supplier.address && (
                  <div className="flex items-center text-xs text-foreground bg-muted/60 p-2.5 rounded-xl border border-border">
                    <RiMapPinLine className="w-3.5 h-3.5 mr-2.5 text-muted-foreground flex-shrink-0" />
                    <span className="truncate">{supplier.address}</span>
                  </div>
                )}

                {supplier.website && (
                  <a
                    href={supplier.website.startsWith('http') ? supplier.website : `https://${supplier.website}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center text-xs text-primary bg-primary/10 p-2.5 rounded-xl border border-primary/20 hover:underline"
                  >
                    <RiGlobalLine className="w-3.5 h-3.5 mr-2.5 flex-shrink-0" />
                    <span className="truncate">Supplier Portal</span>
                    <RiExternalLinkLine className="w-3 h-3 ml-auto opacity-70" />
                  </a>
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-border flex gap-2">
              <button
                onClick={() => handleOpenEdit(supplier)}
                className="flex-1 py-2 text-xs font-bold text-foreground border border-border rounded-xl hover:bg-muted transition-colors flex items-center justify-center space-x-1"
              >
                <RiEditLine className="w-3.5 h-3.5" />
                <span>Edit Vendor</span>
              </button>
              {onDelete && (
                <button
                  onClick={() => {
                    if (confirm(`Remove supplier "${supplier.name}"?`)) {
                      onDelete(supplier.id);
                    }
                  }}
                  className="p-2 text-muted-foreground hover:text-red-500 rounded-xl hover:bg-muted transition-colors"
                  title="Delete Supplier"
                >
                  <RiDeleteBinLine className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}

        {filteredSuppliers.length === 0 && (
          <div className="col-span-full text-center py-16 bg-card rounded-3xl border border-dashed border-border">
            <RiBuilding2Line className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
            <h4 className="font-bold text-foreground">No Suppliers Found</h4>
            <p className="text-xs text-muted-foreground mt-1">
              Add a supplier or adjust search query to see entries.
            </p>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card text-card-foreground border border-border rounded-3xl w-full max-w-lg p-6 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-border">
              <h3 className="text-lg font-bold text-foreground flex items-center">
                <RiBuilding2Line className="w-5 h-5 mr-2 text-primary" />
                {editingSupplier ? 'Edit Vendor Details' : 'Add New Vendor'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <RiCloseLine className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                  Company / Vendor Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lion Breweries, Bidfood NZ, Gilmours"
                  value={formData.name || ''}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-background text-foreground border border-border rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dave Miller (Account Rep)"
                    value={formData.contactPerson || ''}
                    onChange={e => setFormData({ ...formData, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-primary"
                  >
                    {categories.filter(c => c !== 'All').map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="orders@supplier.co.nz"
                    value={formData.email || ''}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                    Phone / Mobile
                  </label>
                  <input
                    type="tel"
                    placeholder="0800 123 456"
                    value={formData.phone || ''}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-background text-foreground border border-border rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                  Physical Address / Warehouse
                </label>
                <input
                  type="text"
                  placeholder="e.g. 14 Supply Road, Industrial Park, Auckland"
                  value={formData.address || ''}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3.5 py-2 bg-background text-foreground border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                  Website / Ordering Portal
                </label>
                <input
                  type="text"
                  placeholder="e.g. portal.supplier.co.nz"
                  value={formData.website || ''}
                  onChange={e => setFormData({ ...formData, website: e.target.value })}
                  className="w-full px-3.5 py-2 bg-background text-foreground border border-border rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-muted-foreground hover:bg-muted transition-colors rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs font-bold shadow-md"
                >
                  {editingSupplier ? 'Save Changes' : 'Create Vendor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuppliersView;