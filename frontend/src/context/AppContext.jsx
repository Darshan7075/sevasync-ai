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
  const [notifications, setNotifications] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [meta, setMeta] = useState({ crisisMode: false });
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // --- Data Fetching ---
  const refreshData = useCallback(async () => {
    try {
      const [reps, vols, tks, res, bld, notifs] = await Promise.all([
        api.getReports(),
        api.getVolunteers(),
        api.getTasks(),
        api.getResources(),
        api.getBloodBank(),
        api.getNotifications()
      ]);

      setReports(reps);
      setVolunteers(vols);
      setTasks(tks);
      setResources(res);
      setBloodInventory(bld);
      setNotifications(notifs);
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
    const res = await fetch('/api/ai/auto-assign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reportId })
    });
    const data = await res.json();
    if (data.error) {
      toast.error(data.error);
      return null;
    }
    toast.success(data.message);
    refreshData();
    return data;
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

  // --- Profile & Auth ---
  const login = (email, password) => {
    // Simulated login for demo
    toast.success("Welcome back, Commander.");
    router.push('/dashboard');
  };

  const logout = () => { setUser(null); localStorage.removeItem('sevasync_user'); router.push('/'); };

  // --- Stats Computation ---
  const stats = useMemo(() => ({
    people_helped: reports.filter(r => r.status === 'Resolved').reduce((acc, r) => acc + (r.affectedPeople || 0), 0) + 1200,
    active_cases: reports.filter(r => r.status !== 'Resolved').length,
    completed_missions: tasks.filter(t => t.status === 'Completed').length,
    resources_available: resources.reduce((acc, r) => acc + r.availableQuantity, 0),
    network_status: "Optimal"
  }), [reports, tasks, resources]);

  const value = {
    reports, tasks, volunteers, resources, bloodInventory, notifications, activityLogs, meta, user, loading, stats,
    refreshData, getAIResponse, matchVolunteers, autoAssign, processNewReport, updateTask, completeTask,
    login, logout, setUser, setMeta
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useAppContext = () => useContext(AppContext);
