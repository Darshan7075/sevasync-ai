import React, { useState, useMemo } from 'react';
import {
  Search,
  Target,
  Clock,
  MapPin,
  Users,
  Activity,
  AlertCircle,
  CheckCircle2,
  Layers,
  Eye,
  Pencil,
  Trash2,
  Calendar,
  X,
  Stethoscope,
  Utensils,
  Droplets,
  Home,
  GraduationCap,
  Plus,
  FileText,
  UserCheck,
  User,
} from 'lucide-react';
import { reportService, volunteerService } from '../services/api';
import { optimisticUpdate } from '../utils/statusUpdater';

const STATUS_DISPLAY = {
  Pending: 'Pending',
  Assigned: 'In Progress',
  'In Progress': 'In Progress',
  Resolved: 'Completed',
  Completed: 'Completed',
};

const PRIORITY_BADGE = {
  High: 'bg-red-50 text-red-700 border-red-200',
  Critical: 'bg-red-50 text-red-700 border-red-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-[#ECFDF5] text-[#073F36] border-[#D1FAE5]',
};

const STATUS_BADGE = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  'In Progress': 'bg-[#CCFBF1] text-[#0F766E] border-[#0F766E]/30',
  Completed: 'bg-[#16A34A] text-white border-[#16A34A]',
};

const getTaskIcon = (issue) => {
  const key = String(issue || '').toLowerCase();
  if (key.includes('medical')) return Stethoscope;
  if (key.includes('food')) return Utensils;
  if (key.includes('water')) return Droplets;
  if (key.includes('shelter')) return Home;
  if (key.includes('education')) return GraduationCap;
  return Target;
};

const isPastDueTask = (task) => {
  const displayStatus = STATUS_DISPLAY[task.status || 'Pending'] || 'Pending';
  if (displayStatus === 'Completed') return false;
  const targetDateStr = task.dueDate || task.timestamp;
  if (!targetDateStr) return false;
  const dt = new Date(targetDateStr);
  if (Number.isNaN(dt.getTime())) return false;
  if (task.dueDate) {
    return Date.now() > dt.getTime() + 24 * 60 * 60 * 1000;
  }
  return Date.now() - dt.getTime() > 24 * 60 * 60 * 1000;
};

const formatDateLabel = (dateStr) => {
  if (!dateStr) return 'Not set';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const TasksPage = ({ reports = [], volunteers = [], setReports }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [volunteerFilter, setVolunteerFilter] = useState('All');
  const [dueFilter, setDueFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  const [viewTask, setViewTask] = useState(null);
  const [editTask, setEditTask] = useState(null);
  const [editStatus, setEditStatus] = useState('Pending');
  const [editVolunteerId, setEditVolunteerId] = useState('');
  const [editDueDate, setEditDueDate] = useState('');

  const [addWorkOpen, setAddWorkOpen] = useState(false);
  const [savingWork, setSavingWork] = useState(false);
  const [newWork, setNewWork] = useState({
    issue: 'Food',
    description: '',
    area: 'Ahmedabad',
    volunteerId: '',
    priority: 'Medium',
    dueDate: '',
  });

  const [deleteConfirmTask, setDeleteConfirmTask] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4500);
  };

  const handleUpdateStatus = async (id, backendStatus) => {
    await optimisticUpdate(
      () => reportService.updateStatus(id, backendStatus),
      setReports,
      (prev) => prev.map((r) => (r.id === id ? { ...r, status: backendStatus } : r))
    );
    const label = STATUS_DISPLAY[backendStatus] || backendStatus;
    showFeedback('success', `Work status updated to ${label}.`);
    if (viewTask?.id === id) {
      setViewTask((prev) => (prev ? { ...prev, status: backendStatus } : null));
    }
  };

  const handleAssign = async (reportId, volunteerId) => {
    const vol = volunteers.find((v) => String(v.id) === String(volunteerId));
    await optimisticUpdate(
      () => volunteerService.assign(reportId, volunteerId),
      setReports,
      (prev) =>
        prev.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status: r.status === 'Resolved' ? 'Resolved' : 'Assigned',
                assignedVolunteerId: volunteerId,
                assignedVolunteerName: vol?.name || `Volunteer ${volunteerId}`,
              }
            : r
        )
    );
    showFeedback('success', `Assigned ${vol?.name || 'volunteer'} to this work.`);
    if (viewTask?.id === reportId) {
      setViewTask((prev) =>
        prev
          ? {
              ...prev,
              status: prev.status === 'Resolved' ? 'Resolved' : 'Assigned',
              assignedVolunteerId: volunteerId,
              assignedVolunteerName: vol?.name || `Volunteer ${volunteerId}`,
            }
          : null
      );
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newWork.description.trim() || !newWork.area.trim()) {
      showFeedback('error', 'Please describe the work and enter where help is needed.');
      return;
    }

    setSavingWork(true);
    try {
      const payload = {
        ngo_name: 'SevaSync Community Hub',
        area: newWork.area.trim(),
        city: newWork.area.trim(),
        issue_type: newWork.issue,
        description: newWork.description.trim(),
        people_affected: 1,
        resource_needed: `${newWork.issue} Support`,
        lat: 23.0225,
        lng: 72.5714,
      };
      const res = await reportService.create(payload);
      let created = res.data;

      if (created && newWork.volunteerId) {
        try {
          await volunteerService.assign(created.id, newWork.volunteerId);
          const vol = volunteers.find((v) => String(v.id) === String(newWork.volunteerId));
          created = {
            ...created,
            status: 'Assigned',
            assignedVolunteerId: newWork.volunteerId,
            assignedVolunteerName: vol?.name || `Volunteer ${newWork.volunteerId}`,
          };
        } catch (assignErr) {
          console.error('Volunteer assign after create failed:', assignErr);
        }
      }

      if (created) {
        const enriched = {
          ...created,
          urgency: newWork.priority,
          dueDate: newWork.dueDate || undefined,
        };
        setReports((prev) => [enriched, ...prev]);
        showFeedback('success', 'New work saved to the database.');
      }

      setNewWork({
        issue: 'Food',
        description: '',
        area: 'Ahmedabad',
        volunteerId: '',
        priority: 'Medium',
        dueDate: '',
      });
      setAddWorkOpen(false);
    } catch (err) {
      console.error('Create task failed:', err);
      showFeedback('error', 'Could not save to the backend server. Please check that the backend is running.');
    } finally {
      setSavingWork(false);
    }
  };

  const handleDeleteTask = async (id) => {
    await optimisticUpdate(
      () => reportService.delete(id),
      setReports,
      (prev) => prev.filter((r) => r.id !== id)
    );
    if (viewTask?.id === id) setViewTask(null);
    if (editTask?.id === id) setEditTask(null);
    setDeleteConfirmTask(null);
    showFeedback('success', 'Work item deleted.');
  };

  const openEditModal = (task) => {
    setEditTask(task);
    setEditStatus(task.status || 'Pending');
    setEditVolunteerId(task.assignedVolunteerId ? String(task.assignedVolunteerId) : '');
    setEditDueDate(task.dueDate || '');
  };

  const saveEditModal = async (e) => {
    e.preventDefault();
    if (!editTask) return;
    if (editVolunteerId && String(editVolunteerId) !== String(editTask.assignedVolunteerId || '')) {
      await handleAssign(editTask.id, editVolunteerId);
    }
    if (editStatus && editStatus !== editTask.status) {
      await handleUpdateStatus(editTask.id, editStatus);
    }
    if (editDueDate !== (editTask.dueDate || '')) {
      setReports((prev) =>
        prev.map((r) => (r.id === editTask.id ? { ...r, dueDate: editDueDate || undefined } : r))
      );
    }
    setEditTask(null);
  };

  // 1. Five Large Statistics Cards
  const stats = useMemo(() => {
    const total = reports.length;
    const notStarted = reports.filter(
      (r) => (STATUS_DISPLAY[r.status || 'Pending'] || 'Pending') === 'Pending'
    ).length;
    const beingDone = reports.filter(
      (r) => STATUS_DISPLAY[r.status] === 'In Progress'
    ).length;
    const finished = reports.filter(
      (r) => STATUS_DISPLAY[r.status] === 'Completed'
    ).length;
    const needsAttention = reports.filter(isPastDueTask).length;

    return [
      { label: 'All Work', value: total, icon: Layers, accent: 'bg-[#D1FAE5] text-[#073F36]' },
      { label: 'Not Started', value: notStarted, icon: Clock, accent: 'bg-amber-50 text-amber-700' },
      { label: 'Being Done', value: beingDone, icon: Activity, accent: 'bg-[#ECFDF5] text-[#0F766E]' },
      { label: 'Finished', value: finished, icon: CheckCircle2, accent: 'bg-emerald-50 text-[#16A34A]' },
      { label: 'Needs Attention', value: needsAttention, icon: AlertCircle, accent: 'bg-red-50 text-red-700' },
    ];
  }, [reports]);

  // 2. Filtered & Sorted Tasks
  const filteredTasks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const urgencyRank = { Critical: 4, High: 3, Medium: 2, Low: 1 };

    const list = reports.filter((t) => {
      const text = `${t.id || ''} ${t.issue || t.issue_type || ''} ${t.description || ''} ${
        t.area || t.city || ''
      }`.toLowerCase();
      const matchSearch = !q || text.includes(q);
      const displaySt = STATUS_DISPLAY[t.status || 'Pending'] || 'Pending';
      const matchStatus = statusFilter === 'All' || displaySt === statusFilter;
      const matchPriority = priorityFilter === 'All' || (t.urgency || 'Medium') === priorityFilter;
      const assignedName = t.assignedVolunteerName || '';
      const matchVolunteer =
        volunteerFilter === 'All' ||
        (volunteerFilter === 'Unassigned' && !assignedName) ||
        assignedName === volunteerFilter;
      const pastDue = isPastDueTask(t);
      const matchDue =
        dueFilter === 'All' ||
        (dueFilter === 'Past Due' && pastDue) ||
        (dueFilter === 'On Time' && !pastDue);

      return matchSearch && matchStatus && matchPriority && matchVolunteer && matchDue;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'urgency') {
        return (urgencyRank[b.urgency] || 0) - (urgencyRank[a.urgency] || 0);
      }
      if (sortBy === 'people') {
        return (Number(b.people || b.people_affected) || 0) - (Number(a.people || a.people_affected) || 0);
      }
      const ta = new Date(a.timestamp || 0).getTime() || 0;
      const tb = new Date(b.timestamp || 0).getTime() || 0;
      return sortBy === 'oldest' ? ta - tb : tb - ta;
    });
  }, [reports, searchTerm, statusFilter, priorityFilter, volunteerFilter, dueFilter, sortBy]);

  const volunteerNames = useMemo(
    () => Array.from(new Set(volunteers.map((v) => v.name).filter(Boolean))).slice(0, 40),
    [volunteers]
  );

  return (
    <div className="min-h-screen bg-[#F7FAF8] pb-20">
      <div className="max-w-[1650px] mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* 2. Page Header */}
        <header className="bg-white rounded-3xl border border-[#D1FAE5] shadow-sm p-7 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#ECFDF5] border border-[#D1FAE5] text-[#0F766E] text-xs font-bold">
              <Target size={14} /> {reports.length.toLocaleString()} Total Work Items
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#172B26] tracking-tight">
              Manage Work
            </h1>
            <p className="text-base text-slate-600">
              See what needs to be done and who can help.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAddWorkOpen(true)}
            className="px-7 py-4 rounded-2xl bg-[#16A34A] hover:bg-[#0F766E] text-white text-base font-bold inline-flex items-center justify-center gap-2.5 shadow-sm transition-colors self-start md:self-auto"
          >
            <Plus size={20} /> Add New Work
          </button>
        </header>

        {feedback && (
          <div
            className={`p-4 rounded-2xl border text-sm font-semibold flex items-center justify-between ${
              feedback.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-[#ECFDF5] border-[#0F766E]/30 text-[#073F36]'
            }`}
          >
            <span>{feedback.text}</span>
            <button onClick={() => setFeedback(null)} className="text-xs underline">
              Close
            </button>
          </div>
        )}

        {/* 3. Five Large Rectangular Statistics Cards */}
        <section className="overflow-x-auto pb-2">
          <div className="grid grid-cols-5 gap-5 min-w-[980px]">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="bg-white rounded-3xl border border-[#D1FAE5] shadow-sm hover:shadow-md transition-all p-7 flex items-center justify-between gap-4 min-h-[144px]"
              >
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-slate-600">{stat.label}</p>
                  <p className="text-4xl font-bold text-[#172B26] tracking-tight">
                    {stat.value.toLocaleString()}
                  </p>
                </div>
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 ${stat.accent}`}>
                  <stat.icon size={30} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Search & Filter Toolbar */}
        <section className="bg-white rounded-3xl border border-[#D1FAE5] shadow-sm p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="lg:col-span-2 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#0F766E]" size={18} />
              <input
                type="text"
                placeholder="Search work by title, place, or #ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full py-3.5 pl-11 pr-4 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5] text-sm text-[#172B26] placeholder:text-slate-400 outline-none focus:bg-white focus:border-[#0F766E]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-3.5 px-4 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5] text-sm text-[#172B26] font-medium outline-none focus:bg-white focus:border-[#0F766E]"
            >
              <option value="All">All Status</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="py-3.5 px-4 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5] text-sm text-[#172B26] font-medium outline-none focus:bg-white focus:border-[#0F766E]"
            >
              <option value="All">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              value={volunteerFilter}
              onChange={(e) => setVolunteerFilter(e.target.value)}
              className="py-3.5 px-4 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5] text-sm text-[#172B26] font-medium outline-none focus:bg-white focus:border-[#0F766E]"
            >
              <option value="All">All Volunteers</option>
              <option value="Unassigned">Unassigned</option>
              {volunteerNames.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>

            <div className="flex gap-2">
              <select
                value={dueFilter}
                onChange={(e) => setDueFilter(e.target.value)}
                className="flex-1 py-3.5 px-3 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5] text-sm text-[#172B26] font-medium outline-none focus:bg-white focus:border-[#0F766E]"
              >
                <option value="All">All Dates</option>
                <option value="On Time">On Time</option>
                <option value="Past Due">Past Due</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="flex-1 py-3.5 px-3 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5] text-sm text-[#172B26] font-medium outline-none focus:bg-white focus:border-[#0F766E]"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="urgency">Priority</option>
                <option value="people">Most People</option>
              </select>
            </div>
          </div>
        </section>

        {/* 4. Big, Spacious Task Cards (One Large Card Per Row) */}
        {filteredTasks.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-[#0F766E]/30 p-16 text-center space-y-3">
            <p className="text-lg font-bold text-[#172B26]">No work items match your filters</p>
            <p className="text-sm text-slate-500">
              Try clearing your search or click &ldquo;Add New Work&rdquo; to create a new task.
            </p>
          </div>
        ) : (
          <section className="space-y-6">
            {filteredTasks.slice(0, 25).map((task) => {
              const TaskIcon = getTaskIcon(task.issue || task.issue_type);
              const title = `${task.issue || task.issue_type || 'Community'} Help Needed`;
              const displayStatus = STATUS_DISPLAY[task.status || 'Pending'] || 'Pending';
              const priority = task.urgency || 'Medium';
              const priorityNote =
                priority === 'High' || priority === 'Critical'
                  ? 'Needs fast help'
                  : priority === 'Medium'
                  ? 'Normal timing'
                  : 'Can wait';
              const location = task.area || task.city || 'Unspecified';
              const assignedVol = volunteers.find(
                (v) =>
                  (task.assignedVolunteerId && String(v.id) === String(task.assignedVolunteerId)) ||
                  (task.assignedVolunteerName && v.name === task.assignedVolunteerName)
              );
              const assignedName = assignedVol?.name || task.assignedVolunteerName;
              const isUnassigned = !assignedName;
              const pastDue = isPastDueTask(task);
              const dueDisplay = formatDateLabel(task.dueDate || task.timestamp);

              return (
                <article
                  key={task.id}
                  className={`rounded-3xl border shadow-sm hover:shadow-md transition-all p-8 sm:p-10 space-y-7 ${
                    displayStatus === 'Completed'
                      ? 'bg-[#ECFDF5]/60 border-[#16A34A]/30'
                      : displayStatus === 'In Progress'
                      ? 'bg-white border-[#0F766E]/40'
                      : 'bg-white border-[#D1FAE5]'
                  }`}
                >
                  {/* Top Row: Task Icon, Title, Description, Location, Help Request & Status */}
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="flex items-start gap-5 flex-1 min-w-0">
                      <div className="w-16 h-16 rounded-2xl bg-[#D1FAE5] text-[#073F36] flex items-center justify-center shrink-0">
                        <TaskIcon size={32} />
                      </div>
                      <div className="space-y-2.5 min-w-0 flex-1">
                        <h3 className="text-2xl font-bold text-[#172B26] leading-snug">
                          {title}
                        </h3>
                        <p className="text-base text-slate-600 leading-relaxed max-w-3xl">
                          {task.description || 'Community assistance needed in this area.'}
                        </p>
                        <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-slate-600 pt-1">
                          <span className="inline-flex items-center gap-1.5 text-[#0F766E]">
                            <MapPin size={15} /> {location}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[#073F36] bg-[#ECFDF5] px-3 py-1 rounded-xl border border-[#D1FAE5]">
                            <FileText size={14} /> Help Request #{task.id}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users size={15} /> {task.people || task.people_affected || 1} people need help
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 self-start">
                      <span
                        className={`inline-block px-5 py-2.5 rounded-2xl text-sm font-bold border ${
                          STATUS_BADGE[displayStatus] || 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {displayStatus}
                      </span>
                    </div>
                  </div>

                  {/* Middle Row: Volunteer, Priority, and Due Date in Separate Spacious Sections */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {/* Volunteer Section */}
                    <div className="p-5 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5] flex items-center gap-4">
                      {isUnassigned ? (
                        <>
                          <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] border border-[#D1FAE5] text-[#0F766E] flex items-center justify-center shrink-0">
                            <User size={22} />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-500 uppercase">Helper</p>
                            <p className="text-sm font-bold text-[#172B26]">No Helper Assigned Yet</p>
                            <p className="text-xs text-[#0F766E] mt-0.5">Use Edit to pick a volunteer</p>
                          </div>
                        </>
                      ) : (
                        <>
                          {assignedVol?.photo || assignedVol?.avatar ? (
                            <img
                              src={assignedVol.photo || assignedVol.avatar}
                              alt={assignedName}
                              className="w-12 h-12 rounded-2xl object-cover border border-[#D1FAE5] shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-2xl bg-[#073F36] text-white flex items-center justify-center font-bold text-base uppercase shrink-0">
                              {assignedName[0]}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-500 uppercase">Helper</p>
                            <p className="text-sm font-bold text-[#172B26] truncate">{assignedName}</p>
                            <p className="text-xs text-[#16A34A] font-semibold mt-0.5">
                              {assignedVol?.status || assignedVol?.availability || 'Available'}
                            </p>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Priority Section */}
                    <div className="p-5 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5] flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase">How Urgent</p>
                        <p className="text-sm font-bold text-[#172B26] mt-1">{priorityNote}</p>
                      </div>
                      <span
                        className={`px-4 py-1.5 rounded-full text-xs font-bold border shrink-0 ${
                          PRIORITY_BADGE[priority] || 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {priority}
                      </span>
                    </div>

                    {/* Due Date Section */}
                    <div className="p-5 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5] flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase">Finish By</p>
                        <p className="text-sm font-bold text-[#172B26] inline-flex items-center gap-1.5 mt-1">
                          <Calendar size={15} className="text-[#0F766E]" />
                          {dueDisplay}
                        </p>
                      </div>
                      {pastDue && (
                        <span className="px-3 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-bold shrink-0">
                          Past Due
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Bottom Row: Clear, Separate Large Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[#D1FAE5]">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setViewTask(task)}
                        className="px-6 py-3.5 rounded-2xl bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#073F36] border border-[#D1FAE5] text-sm font-bold inline-flex items-center gap-2 transition-colors"
                      >
                        <Eye size={17} /> View Details
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        className="px-6 py-3.5 rounded-2xl bg-[#0F766E] hover:bg-[#073F36] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
                      >
                        <Pencil size={16} /> Edit Work
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDeleteConfirmTask(task)}
                      className="px-5 py-3.5 rounded-2xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 text-sm font-bold inline-flex items-center gap-2 transition-colors"
                    >
                      <Trash2 size={16} /> Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>

      {/* 6. Simple Add New Work Modal (Create Task) */}
      {addWorkOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTask}
            className="bg-white rounded-3xl border border-[#D1FAE5] shadow-xl max-w-lg w-full p-7 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#172B26]">Create Task</h2>
                <p className="text-xs text-slate-500">Fill in these simple details to add new work.</p>
              </div>
              <button
                type="button"
                onClick={() => setAddWorkOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-[#F7FAF8]"
              >
                <X size={18} />
              </button>
            </div>

            <label className="block text-sm font-semibold text-[#172B26]">
              What work needs to be done?
              <select
                value={newWork.issue}
                onChange={(e) => setNewWork({ ...newWork, issue: e.target.value })}
                className="mt-1.5 w-full py-3 px-3.5 rounded-2xl border border-[#D1FAE5] bg-[#F7FAF8] text-sm text-[#172B26]"
              >
                {['Food', 'Medical', 'Water', 'Shelter', 'Education'].map((t) => (
                  <option key={t} value={t}>{t} Help</option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-semibold text-[#172B26]">
              Describe the work.
              <textarea
                rows={3}
                required
                value={newWork.description}
                onChange={(e) => setNewWork({ ...newWork, description: e.target.value })}
                placeholder="Example: Deliver 25 food packets to families near the bus stand."
                className="mt-1.5 w-full py-3 px-3.5 rounded-2xl border border-[#D1FAE5] bg-[#F7FAF8] text-sm text-[#172B26]"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-sm font-semibold text-[#172B26]">
                Where is help needed?
                <input
                  type="text"
                  required
                  value={newWork.area}
                  onChange={(e) => setNewWork({ ...newWork, area: e.target.value })}
                  placeholder="Example: Ahmedabad"
                  className="mt-1.5 w-full py-3 px-3.5 rounded-2xl border border-[#D1FAE5] bg-[#F7FAF8] text-sm text-[#172B26]"
                />
              </label>

              <label className="block text-sm font-semibold text-[#172B26]">
                Choose priority.
                <select
                  value={newWork.priority}
                  onChange={(e) => setNewWork({ ...newWork, priority: e.target.value })}
                  className="mt-1.5 w-full py-3 px-3.5 rounded-2xl border border-[#D1FAE5] bg-[#F7FAF8] text-sm text-[#172B26]"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-sm font-semibold text-[#172B26]">
                Choose a volunteer.
                <select
                  value={newWork.volunteerId}
                  onChange={(e) => setNewWork({ ...newWork, volunteerId: e.target.value })}
                  className="mt-1.5 w-full py-3 px-3.5 rounded-2xl border border-[#D1FAE5] bg-[#F7FAF8] text-sm text-[#172B26]"
                >
                  <option value="">Leave Unassigned</option>
                  {volunteers.slice(0, 50).map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.role || v.skill || 'Helper'})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-semibold text-[#172B26]">
                When should it be finished?
                <input
                  type="date"
                  value={newWork.dueDate}
                  onChange={(e) => setNewWork({ ...newWork, dueDate: e.target.value })}
                  className="mt-1.5 w-full py-3 px-3.5 rounded-2xl border border-[#D1FAE5] bg-[#F7FAF8] text-sm text-[#172B26]"
                />
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAddWorkOpen(false)}
                className="px-5 py-3 rounded-2xl border border-[#D1FAE5] text-[#172B26] text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingWork}
                className="px-6 py-3 rounded-2xl bg-[#16A34A] hover:bg-[#0F766E] text-white text-sm font-bold disabled:opacity-60"
              >
                {savingWork ? 'Saving...' : 'Save Work'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 7. Work Details Modal (Task Details) */}
      {viewTask && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#D1FAE5] shadow-xl max-w-lg w-full p-7 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-[#0F766E]">Task Details</span>
                <h2 className="text-2xl font-bold text-[#172B26]">
                  {viewTask.issue || viewTask.issue_type || 'Community'} Help Needed
                </h2>
              </div>
              <button
                onClick={() => setViewTask(null)}
                className="p-2 rounded-xl text-slate-400 hover:bg-[#F7FAF8]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="p-4 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5]">
                <p className="text-xs font-bold text-slate-500 uppercase mb-1">What needs to be done</p>
                <p className="text-[#172B26]">{viewTask.description || 'No description provided.'}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5]">
                  <p className="text-xs font-bold text-slate-500">Where help is needed</p>
                  <p className="font-bold text-[#172B26] mt-0.5">{viewTask.area || viewTask.city || 'Unspecified'}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5]">
                  <p className="text-xs font-bold text-slate-500">Who is helping</p>
                  <p className="font-bold text-[#172B26] mt-0.5">{viewTask.assignedVolunteerName || 'Unassigned'}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5]">
                  <p className="text-xs font-bold text-slate-500">When it should be finished</p>
                  <p className="font-bold text-[#172B26] mt-0.5">{formatDateLabel(viewTask.dueDate || viewTask.timestamp)}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#F7FAF8] border border-[#D1FAE5]">
                  <p className="text-xs font-bold text-slate-500">Current progress</p>
                  <p className="font-bold text-[#0F766E] mt-0.5">{STATUS_DISPLAY[viewTask.status || 'Pending'] || 'Pending'}</p>
                </div>
              </div>

              <p className="text-xs text-slate-500">
                Related help request: <strong>Help Request #{viewTask.id}</strong>
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2 border-t border-[#D1FAE5]">
              <button
                type="button"
                onClick={() => handleUpdateStatus(viewTask.id, 'In Progress')}
                className="px-4 py-2.5 rounded-xl bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#073F36] text-xs font-bold"
              >
                Mark In Progress
              </button>
              <button
                type="button"
                onClick={() => handleUpdateStatus(viewTask.id, 'Resolved')}
                className="px-4 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#0F766E] text-white text-xs font-bold"
              >
                Mark Completed
              </button>
              <button
                type="button"
                onClick={() => {
                  const t = viewTask;
                  setViewTask(null);
                  openEditModal(t);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#0F766E] text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <UserCheck size={14} /> Assign Volunteer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit / Assign Volunteer Modal */}
      {editTask && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={saveEditModal}
            className="bg-white rounded-3xl border border-[#D1FAE5] shadow-xl max-w-md w-full p-7 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#172B26]">Edit Work (#{editTask.id})</h2>
              <button
                type="button"
                onClick={() => setEditTask(null)}
                className="p-2 rounded-xl text-slate-400 hover:bg-[#F7FAF8]"
              >
                <X size={18} />
              </button>
            </div>

            <label className="block text-sm font-semibold text-[#172B26]">
              Current Progress
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="mt-1.5 w-full py-3 px-3.5 rounded-2xl border border-[#D1FAE5] bg-[#F7FAF8] text-sm text-[#172B26]"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Completed</option>
              </select>
            </label>

            <label className="block text-sm font-semibold text-[#172B26]">
              Assign Volunteer
              <select
                value={editVolunteerId}
                onChange={(e) => setEditVolunteerId(e.target.value)}
                className="mt-1.5 w-full py-3 px-3.5 rounded-2xl border border-[#D1FAE5] bg-[#F7FAF8] text-sm text-[#172B26]"
              >
                <option value="">Unassigned</option>
                {volunteers.slice(0, 50).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.role || v.skill || 'Helper'} · {v.city || v.location || 'N/A'})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-semibold text-[#172B26]">
              Due Date
              <input
                type="date"
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
                className="mt-1.5 w-full py-3 px-3.5 rounded-2xl border border-[#D1FAE5] bg-[#F7FAF8] text-sm text-[#172B26]"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditTask(null)}
                className="px-4 py-2.5 rounded-2xl border border-[#D1FAE5] text-[#172B26] text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-2xl bg-[#16A34A] hover:bg-[#0F766E] text-white text-xs font-bold"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmTask && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-red-200 shadow-xl max-w-sm w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#172B26]">Delete this work?</h2>
            <p className="text-sm text-slate-600">
              Are you sure you want to delete <strong>Help Request #{deleteConfirmTask.id}</strong>? This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmTask(null)}
                className="px-4 py-2.5 rounded-2xl border border-[#D1FAE5] text-[#172B26] text-xs font-bold"
              >
                Keep It
              </button>
              <button
                type="button"
                onClick={() => handleDeleteTask(deleteConfirmTask.id)}
                className="px-4 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TasksPage;
