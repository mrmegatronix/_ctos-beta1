import React, { useState } from 'react';
import { EntertainmentEvent } from '../types';
import { formatDate, formatTime, generateId } from '../utils';
import {
  RiMusicLine,
  RiMic2Line,
  RiTvLine,
  RiTrophyLine,
  RiCalendarLine,
  RiAddLine,
  RiDeleteBinLine,
  RiEdit2Line,
  RiSearchLine,
  RiMoneyDollarCircleLine,
  RiCloseLine,
  RiSparklingLine
} from '@remixicon/react';

interface EntertainmentViewProps {
  events: EntertainmentEvent[];
  onSave: (item: EntertainmentEvent) => void;
  onDelete?: (id: string) => void;
}

const EntertainmentView: React.FC<EntertainmentViewProps> = ({ events, onSave, onDelete }) => {
  const [filterType, setFilterType] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingEvent, setEditingEvent] = useState<EntertainmentEvent | null>(null);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const [formData, setFormData] = useState<Partial<EntertainmentEvent>>({
    title: '',
    type: 'Band',
    date: new Date(),
    description: '',
    performerName: '',
    cost: 0,
    status: 'confirmed'
  });

  const getIcon = (type: EntertainmentEvent['type']) => {
    switch (type) {
      case 'Band':
        return <RiMusicLine className="w-5 h-5 text-purple-500" />;
      case 'DJ':
        return <RiMic2Line className="w-5 h-5 text-blue-500" />;
      case 'Sport':
        return <RiTrophyLine className="w-5 h-5 text-amber-500" />;
      case 'Quiz':
        return <RiTvLine className="w-5 h-5 text-emerald-500" />;
      default:
        return <RiCalendarLine className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const handleOpenAdd = () => {
    setEditingEvent(null);
    setFormData({
      title: '',
      type: 'Band',
      date: new Date(),
      description: '',
      performerName: '',
      cost: 0,
      status: 'confirmed'
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (evt: EntertainmentEvent) => {
    setEditingEvent(evt);
    setFormData({
      title: evt.title,
      type: evt.type,
      date: evt.date instanceof Date ? evt.date : new Date(evt.date),
      description: evt.description,
      performerName: evt.performerName || '',
      cost: evt.cost || 0,
      status: evt.status
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title?.trim()) return;

    const eventDate = formData.date instanceof Date ? formData.date : new Date(formData.date || Date.now());

    const itemToSave: EntertainmentEvent = {
      id: editingEvent ? editingEvent.id : `ent-${generateId()}`,
      title: formData.title.trim(),
      type: formData.type as any || 'Band',
      date: eventDate,
      description: formData.description?.trim() || '',
      performerName: formData.performerName?.trim() || undefined,
      cost: Number(formData.cost) || 0,
      status: formData.status as any || 'confirmed'
    };

    onSave(itemToSave);
    setIsModalOpen(false);
  };

  const filteredEvents = events.filter(evt => {
    const matchesType = filterType === 'All' || evt.type === filterType;
    const matchesSearch =
      searchQuery === '' ||
      evt.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (evt.performerName && evt.performerName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      evt.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <div className="flex h-full flex-col p-6 space-y-6 bg-background text-white overflow-y-auto relative custom-scrollbar">
      <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 blur-[100px] rounded-full mix-blend-screen z-0 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-500/10 blur-[100px] rounded-full mix-blend-screen z-0 pointer-events-none"></div>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <h2 className="text-2xl font-bold text-white flex items-center">
              <RiMusicLine className="w-7 h-7 mr-3 text-purple-600 dark:text-purple-400" />
              Entertainment & Live Acts Planner
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
              {filteredEvents.length} Gigs Scheduled
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Manage live bands, resident DJs, weekly trivia, and headline venue events.
          </p>
          <a href="https://docs.google.com/spreadsheets/" target="_blank" className="text-xs text-indigo-400 hover:underline mt-2 inline-block">
            Edit Matrix Google Sheet
          </a>
        </div>

        <button
          onClick={handleOpenAdd}
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5 shadow-lg shadow-purple-600/20"
        >
          <RiAddLine className="w-4 h-4" />
          <span>Add Entertainment Event</span>
        </button>
        <div className="flex bg-card border border-border rounded-lg p-1">
          <button onClick={() => setViewMode('calendar')} className={`px-3 py-1 text-xs font-bold rounded ${viewMode === 'calendar' ? 'bg-purple-600 text-white' : 'text-muted-foreground hover:text-foreground'}`}>Calendar</button>
          <button onClick={() => setViewMode('list')} className={`px-3 py-1 text-xs font-bold rounded ${viewMode === 'list' ? 'bg-purple-600 text-white' : 'text-muted-foreground hover:text-foreground'}`}>List</button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-card backdrop-blur-xl border border-border rounded-2xl p-4 mb-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <RiSearchLine className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search events, bands, performers..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-background text-white border border-border rounded-xl text-xs text-foreground outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {['All', 'Band', 'DJ', 'Quiz', 'Sport'].map(type => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                filterType === type
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                  : 'bg-slate-100 dark:bg-muted text-muted-foreground hover:bg-slate-200'
              }`}
            >
              {type === 'All' ? 'All Events' : type}
            </button>
          ))}
        </div>
      </div>

      
      {viewMode === 'calendar' ? (
        <div className="bg-card backdrop-blur-xl border border-border rounded-2xl p-6 flex-1 flex flex-col min-h-[600px]">
          <div className="flex justify-between items-center mb-4">
             <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))} className="p-2 bg-muted hover:bg-muted rounded-lg text-white font-bold">&lt; Prev</button>
             <h3 className="text-xl font-bold text-white">{currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</h3>
             <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))} className="p-2 bg-muted hover:bg-muted rounded-lg text-white font-bold">Next &gt;</button>
          </div>
          <div className="grid grid-cols-7 gap-2 flex-1">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d} className="text-center font-bold text-muted-foreground py-2">{d}</div>)}
            {Array.from({ length: new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay() }).map((_, i) => <div key={`empty-${i}`} className="p-2 opacity-10"></div>)}
            {Array.from({ length: new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate() }).map((_, i) => {
               const day = i + 1;
               const dDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
               const dayEvents = filteredEvents.filter(e => {
                  const evDate = e.date instanceof Date ? e.date : new Date(e.date);
                  return evDate.getDate() === day && evDate.getMonth() === currentMonth.getMonth() && evDate.getFullYear() === currentMonth.getFullYear();
               });
               return (
                  <div key={day} className="bg-muted border border-border p-2 rounded-lg min-h-[100px] flex flex-col">
                     <div className="text-right text-sm font-bold text-foreground0 mb-1">{day}</div>
                     <div className="flex-1 space-y-1 overflow-y-auto">
                        {dayEvents.map(e => (
                           <div key={e.id} onClick={() => handleOpenEdit(e as any)} className="bg-purple-600 text-white text-[10px] p-1 rounded cursor-pointer truncate">
                              {e.title}
                           </div>
                        ))}
                     </div>
                  </div>
               )
            })}
          </div>
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredEvents.map(event => {
          const eventDate = event.date instanceof Date ? event.date : new Date(event.date);

          return (
            <div
              key={event.id}
              className="bg-card backdrop-blur-xl border border-border rounded-3xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 bg-purple-50 dark:bg-purple-950/50 rounded-2xl border border-purple-100 dark:border-purple-900">
                      {getIcon(event.type)}
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-lg">{event.title}</h3>
                      <div className="text-xs text-muted-foreground flex items-center mt-0.5">
                        <RiCalendarLine className="w-3.5 h-3.5 mr-1" />
                        {formatDate(eventDate)} at {formatTime(eventDate)}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                      event.status === 'confirmed'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {event.status}
                  </span>
                </div>

                <p className="text-sm text-muted-foreground mb-4">{event.description}</p>

                {event.performerName && (
                  <div className="mb-4 p-3 bg-background text-white/60 rounded-2xl border border-slate-100 dark:border-border flex justify-between items-center text-xs">
                    <span className="text-muted-foreground font-bold uppercase tracking-wider">Performer / Lineup:</span>
                    <span className="font-bold text-slate-900 dark:text-foreground">{event.performerName}</span>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-border flex justify-between items-center">
                <div className="text-xs font-bold text-slate-900 dark:text-foreground flex items-center">
                  <RiMoneyDollarCircleLine className="w-4 h-4 text-emerald-500 -mr-0.5" />
                  {event.cost ? `Budget: $${event.cost.toFixed(2)}` : 'Free Entry'}
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleOpenEdit(event)}
                    className="p-2 text-foreground0 hover:text-purple-600 dark:hover:text-purple-400 rounded-xl hover:bg-white/10 transition-colors transition-colors"
                    title="Edit Event"
                  >
                    <RiEdit2Line className="w-4 h-4" />
                  </button>
                  {onDelete && (
                    <button
                      onClick={() => {
                        if (confirm(`Remove event "${event.title}"?`)) {
                          onDelete(event.id);
                        }
                      }}
                      className="p-2 text-muted-foreground hover:text-red-600 rounded-xl hover:bg-white/10 transition-colors transition-colors"
                      title="Delete Event"
                    >
                      <RiDeleteBinLine className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredEvents.length === 0 && (
          <div className="col-span-full text-center py-16 bg-card backdrop-blur-xl rounded-3xl border border-dashed border-border">
            <RiMusicLine className="w-12 h-12 text-muted-foreground dark:text-slate-600 mx-auto mb-3" />
            <h4 className="font-bold text-slate-800 dark:text-foreground">No Events Found</h4>
            <p className="text-xs text-muted-foreground mt-1">
              No entertainment matches your current search filters.
            </p>
          </div>
        )}
      </div>
      )}

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card backdrop-blur-xl border border-border rounded-3xl w-full max-w-lg p-6 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100 dark:border-border">
              <h3 className="text-lg font-bold text-white flex items-center">
                <RiSparklingLine className="w-5 h-5 mr-2 text-purple-600" />
                {editingEvent ? 'Edit Entertainment Event' : 'Add Entertainment Event'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-slate-600">
                <RiCloseLine className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. The Acoustic Sessions, Friday Night DJ set"
                  value={formData.title || ''}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-background text-white border border-border rounded-xl text-sm font-semibold text-foreground outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                    Event Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={e => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full px-3 py-2 bg-background text-white border border-border rounded-xl text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="Band">Live Band</option>
                    <option value="DJ">DJ Performance</option>
                    <option value="Quiz">Trivia / Quiz</option>
                    <option value="Sport">Special Sport Screening</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-background text-white border border-border rounded-xl text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="confirmed">Confirmed</option>
                    <option value="pending">Pending Contract</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                    Date & Start Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    onChange={e => setFormData({ ...formData, date: new Date(e.target.value) })}
                    className="w-full px-3 py-2 bg-background text-white border border-border rounded-xl text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                    Artist Fee / Cost ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.cost || ''}
                    onChange={e => setFormData({ ...formData, cost: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 bg-background text-white border border-border rounded-xl text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                  Performer / Band Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. The Black Seeds, DJ Spinner, Quizmaster Mike"
                  value={formData.performerName || ''}
                  onChange={e => setFormData({ ...formData, performerName: e.target.value })}
                  className="w-full px-3.5 py-2 bg-background text-white border border-border rounded-xl text-xs text-foreground outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-1">
                  Event Description & Details
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe venue staging, drink specials or ticketing..."
                  value={formData.description || ''}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  className="w-full p-3 bg-background text-white border border-border rounded-xl text-xs text-foreground outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100 dark:border-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-muted-foreground hover:bg-white/10 transition-colors rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-md"
                >
                  {editingEvent ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EntertainmentView;