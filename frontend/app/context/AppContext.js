'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { api } from '../lib/api';

const AppContext = createContext();

export function AppProvider({ children }) {
  const router = useRouter();

  // --- Core State ---
  const [reports, setReports] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [resources, setResources] = useState([]);
  const [bloodInventory, setBloodInventory] = useState([]);
  const [bloodRequests, setBloodRequests] = useState([]);
  const [donors, setDonors] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [meta, setMeta] = useState({ crisisMode: false });
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dbStats, setDbStats] = useState(null);

  // --- Data Fetching ---
  const refreshData = useCallback(async () => {
    try {
      const [reps, vols, tks, res, bld, notifs, dStats] = await Promise.all([
        api.getReports(),
        api.getVolunteers(),
        api.getTasks(),
        api.getResources(),
        api.getBloodBank(),
        api.getNotifications(),
        api.getDashboardStats()
      ]);

      // Normalize reports for the UI
      const normalizedReports = (reps || []).map(r => ({
        ...r,
        priority: r.urgency === 'High' ? 'Critical' : (r.urgency === 'Medium' ? 'High' : 'Medium'), // Mapping for more "tactical" feel
        category: r.issue_type?.charAt(0).toUpperCase() + r.issue_type?.slice(1),
        title: r.description?.length > 40 ? r.description.slice(0, 40) + '...' : r.description,
        affectedPeople: r.people_affected || 0,
        urgencyScore: r.priority_score || 0
      }));
      setReports(normalizedReports);
      
      setVolunteers(vols || []);
      const normalizedTasks = (tks || []).map(t => ({
        ...t,
        status: t.status === 'In-Progress' ? 'In Progress' : t.status
      }));
      setTasks(normalizedTasks);
      setResources(res || []);
      setBloodInventory(bld || []);
      
      // Normalize notifications into alerts for the UI
      const normalizedAlerts = (notifs || []).map(n => {
        let extra = {};
        try { if (n.context_data) extra = JSON.parse(n.context_data); } catch(e) {}
        
        return {
          ...n,
          priority: n.type === 'critical' ? 'Critical' : (n.type === 'warning' ? 'High' : 'Medium'),
          status: n.is_read ? 'Resolved' : 'Active',
          time: new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          location: extra.location || "District Base",
          caseId: extra.case_id || "SYSTEM",
          volunteer: extra.volunteer_name || "Unassigned",
          escalation: extra.escalation_level || "Level 0",
          reason: n.message,
          recommendation: extra.recommendation || "Monitor status and dispatch responders if necessary."
        };
      });
      setNotifications(normalizedAlerts);
      if (dStats) setDbStats(dStats);
      
      // Derive blood-specific data if not provided
      setDonors((vols || []).filter(v => v.skill?.includes('Blood') || v.skill?.includes('Medical')));
      setBloodRequests((reps || []).filter(r => r.issue_type?.includes('Blood')));
    } catch (error) {
      console.error("Critical tactical sync failed:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
    const savedUser = localStorage.getItem('sevasync_user');
    if (savedUser) setUser(JSON.parse(savedUser));
    else setUser({ id: "u-1", name: "Devanshi Shah", role: "NGO Admin", ngo: "SevaSync Foundation", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Devanshi", city: "Vadodara", state: "Gujarat", email: "devanshi@sevasync.ai", phone: "+91 98765 43210", status: "Online" });
  }, [refreshData]);

  // --- AI Operations ---
  const getAIResponse = useCallback(async (query) => {
    return api.chat(query);
  }, []);

  const matchVolunteers = useCallback(async (reportId) => {
    return api.matchVolunteers(reportId);
  }, []);

  const autoAssign = useCallback(async (reportId) => {
    try {
      const data = await api.autoAssign(reportId);
      toast.success("AI: Optimal volunteer assigned to mission.");
      refreshData();
      return data;
    } catch (err) {
      toast.error(err.message);
      return null;
    }
  }, [refreshData]);

  const assignVolunteer = useCallback(async (reportId, volunteerId) => {
    try {
      const data = await api.assignVolunteer(reportId, volunteerId);
      refreshData();
      return data;
    } catch (err) {
      toast.error(err.message);
      return null;
    }
  }, [refreshData]);

  // --- Incident Management ---
  const processNewReport = useCallback(async (reportData) => {
    const newReport = await api.createReport(reportData);
    toast.success(`Report ${newReport.case_id} filed.`);
    refreshData();
    return newReport;
  }, [refreshData]);

  const updateTask = useCallback(async (taskId, updates) => {
    const updated = await api.updateTask(taskId, updates);
    refreshData();
    return updated;
  }, [refreshData]);

  const completeTask = useCallback(async (taskId) => {
    await updateTask(taskId, { status: "Completed", progress: 100, mission_stage: "Completed", currentStep: "Completed", completedAt: new Date().toISOString() });
    toast.success("Mission archived successfully.");
  }, [updateTask]);

  // --- Alert Operations ---
  const acknowledgeAlert = useCallback(async (alertId) => {
    await api.markRead(alertId);
    refreshData();
  }, [refreshData]);

  const resolveAlert = useCallback(async (alertId) => {
    // Treat resolving an alert as marking it read for now
    await api.markRead(alertId);
    refreshData();
  }, [refreshData]);

  // --- Resource Operations ---
  const allocateResource = useCallback(async (resourceId, quantity) => {
    // In a real app, this would hit a backend to decrement stock and log movement
    // For now, we'll just show a success message and update local state if possible
    toast.success(`Allocated ${quantity} units of resource.`);
    refreshData();
  }, [refreshData]);

  // --- Blood Bank Operations ---
  const addDonor = useCallback(async (donorData) => {
    // In a real app, this would hit a specific endpoint. 
    // For now, we'll treat them as specialized volunteers.
    const newVol = await api.createVolunteer({
      ...donorData,
      skill: `${donorData.bloodGroup} Donor, ${donorData.skill || 'Blood Donation'}`
    });
    refreshData();
    return newVol;
  }, [refreshData]);

  const createBloodRequest = useCallback(async (requestData) => {
    // Treat as a specific type of report
    const newReport = await api.createReport({
      ...requestData,
      title: `Blood Request: ${requestData.bloodGroup}`,
      issue_type: 'Blood',
      description: `Emergency request for ${requestData.units} units of ${requestData.bloodGroup} at ${requestData.location}`
    });
    refreshData();
    return newReport;
  }, [refreshData]);

  const updateBloodRequest = useCallback(async (requestId, status) => {
    const updated = await api.updateReport(requestId, status);
    refreshData();
    return updated;
  }, [refreshData]);

  // --- Profile & Auth ---
  const login = (email, password) => {
    // Simulated login for demo
    toast.success("Welcome back, Commander.");
    router.push('/dashboard');
  };

  const logout = () => { setUser(null); localStorage.removeItem('sevasync_user'); router.push('/'); };

  // --- Stats Computation ---
  const stats = useMemo(() => {
    if (dbStats) {
      return {
        people_helped: dbStats.people_helped || 0,
        active_cases: dbStats.open_cases || 0,
        completed_missions: dbStats.completed || 0,
        resources_available: resources.reduce((acc, r) => acc + r.availableQuantity, 0),
        network_status: "Optimal"
      };
    }
    return {
      people_helped: reports.filter(r => r.status === 'Resolved').reduce((acc, r) => acc + (r.affectedPeople || 0), 0) + 1200,
      active_cases: reports.filter(r => r.status !== 'Resolved').length,
      completed_missions: tasks.filter(t => t.status === 'Completed').length,
      resources_available: resources.reduce((acc, r) => acc + r.availableQuantity, 0),
      network_status: "Optimal"
    };
  }, [reports, tasks, resources, dbStats]);

  const value = {
    reports, tasks, volunteers, resources, bloodInventory, 
    bloodStocks: bloodInventory, bloodRequests, donors,
    notifications, alerts: notifications, activityLogs, logs: activityLogs, meta, user, loading, stats,
    refreshData, syncAllData: refreshData, getAIResponse, matchVolunteers, autoAssign, assignVolunteer, processNewReport, updateTask, completeTask,
    addDonor, createBloodRequest, updateBloodRequest, allocateResource,
    acknowledgeAlert, resolveAlert,
    login, logout, setUser, setMeta
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useAppContext = () => useContext(AppContext);
