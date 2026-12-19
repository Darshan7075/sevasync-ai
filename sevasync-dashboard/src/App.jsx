import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Sidebar from './components/Sidebar.jsx';
import Navbar from './components/Navbar.jsx';
import DemoModeBanner from './components/DemoModeBanner.jsx';
import Dashboard from './pages/Dashboard.jsx';
import LandingPage from './pages/LandingPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import VolunteersPage from './pages/VolunteersPage.jsx';
import NGOsPage from './pages/NGOsPage.jsx';
import ResourcesPage from './pages/ResourcesPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import InventoryPage from './pages/InventoryPage.jsx';
import BloodBankPage from './pages/BloodBankPage.jsx';
import TasksPage from './pages/TasksPage.jsx';
import AlertsPage from './pages/AlertsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import UsersPage from './pages/UsersPage.jsx';
import AIInsightsPage from './pages/AIInsightsPage.jsx';
import HowItWorksPage from './pages/HowItWorksPage.jsx';
import { communityReports, resources as sampleResources, volunteers as sampleVolunteers } from './data/mockData.js';
import './index.css';

const cityCoordinates = {
  Bhopal: [23.2599, 77.4126],
  Indore: [22.7196, 75.8577],
  Ahmedabad: [23.0225, 72.5714],
  Surat: [21.1702, 72.8311],
  Vadodara: [22.3072, 73.1812],
  Mumbai: [19.0760, 72.8777],
  Delhi: [28.7041, 77.1025],
  Pune: [18.5204, 73.8567],
  Rajkot: [22.3039, 70.8022],
  Navsari: [20.9467, 72.9520]
};

const Layout = ({ isSidebarOpen, toggleSidebar, notificationsCount }) => {
  return (
    <div className="flex h-screen overflow-hidden font-sans antialiased bg-[#F7F8F6]">
      <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <Navbar toggleSidebar={toggleSidebar} notificationsCount={notificationsCount} />
        <DemoModeBanner />
        <main className="flex-1 overflow-y-auto scroll-smooth">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [reports, setReports] = useState(() => communityReports.map((report) => ({ ...report, status: 'Pending' })));
  const [volunteers, setVolunteers] = useState(() => sampleVolunteers.map((volunteer) => ({ ...volunteer })));
  const [resources, setResources] = useState(() => sampleResources.map((resource) => ({ ...resource })));
  const [ngos, setNgos] = useState([
    { name: 'Community Relief Network', mission: 'Emergency supplies and field response', sector: 'Medical', coverage: 'Ahmedabad', rating: 4.8, activeMissions: 8, responseTime: '20m', members: 240 },
    { name: 'Coastal Response Collective', mission: 'Flood readiness and family support', sector: 'Rescue', coverage: 'Surat', rating: 4.6, activeMissions: 5, responseTime: '35m', members: 180 },
    { name: 'Gujarat Community Aid', mission: 'Food security and essential resources', sector: 'Nutrition', coverage: 'Vadodara', rating: 4.7, activeMissions: 6, responseTime: '28m', members: 310 },
  ]);
  const [bloodDonors, setBloodDonors] = useState([
    { id: 'demo-donor-1', name: 'Aarav Patel', bloodGroup: 'O+', city: 'Ahmedabad', available: true, lastDonation: '2026-10-12' },
    { id: 'demo-donor-2', name: 'Mira Shah', bloodGroup: 'A-', city: 'Surat', available: true, lastDonation: '2026-09-25' },
    { id: 'demo-donor-3', name: 'Ishaan Mehta', bloodGroup: 'B+', city: 'Vadodara', available: false, lastDonation: '2026-11-03' },
    { id: 'demo-donor-4', name: 'Anaya Desai', bloodGroup: 'AB+', city: 'Rajkot', available: true, lastDonation: '2026-08-19' },
  ]);
  const [bloodInventory, setBloodInventory] = useState([
    { blood_group: 'A+', units_available: 18 }, { blood_group: 'A-', units_available: 7 },
    { blood_group: 'B+', units_available: 14 }, { blood_group: 'B-', units_available: 5 },
    { blood_group: 'O+', units_available: 24 }, { blood_group: 'O-', units_available: 9 },
    { blood_group: 'AB+', units_available: 11 }, { blood_group: 'AB-', units_available: 4 },
  ]);
  const [supplyOrders, setSupplyOrders] = useState([
    { id: 'DEMO-9912', volunteer: 'Sample Volunteer', item: '50x Food Packages', status: 'Delivered', time: '2h ago', urgency: 'Low', location: 'Vadodara' },
    { id: 'DEMO-9943', volunteer: 'Sample Volunteer', item: '10x Medical Kits', status: 'In Transit', time: '15m ago', urgency: 'High', location: 'Surat' },
  ]);

  const [isLoading, setIsLoading] = useState(true);
  const [notifications, setNotifications] = useState(() => [
      { id: 1, type: 'CRITICAL', category: 'Mission', title: 'New Emergency Report', message: 'Medical emergency reported in Sector-07. Urgent triage required.', time: '2m ago', iconName: 'ShieldAlert', color: 'text-rose-500', bg: 'bg-rose-50' },
      { id: 2, type: 'SUCCESS', category: 'Logistics', title: 'Resource Dispatched', message: '120 units of Food Packs successfully dispatched to Ahmedabad Hub.', time: '14m ago', iconName: 'Truck', color: 'text-emerald-500', bg: 'bg-emerald-50' },
      { id: 3, type: 'INFO', category: 'Personnel', title: 'Task Completed', message: 'A sample volunteer finished a demo task in Bhopal.', time: '1h ago', iconName: 'CheckCircle2', color: 'text-blue-500', bg: 'bg-blue-50' },
      { id: 4, type: 'WARNING', category: 'Resources', title: 'Low Stock Alert', message: 'Oxygen Cylinders in Surat storage falling below 15% threshold.', time: '3h ago', iconName: 'AlertTriangle', color: 'text-amber-500', bg: 'bg-amber-50' },
      { id: 5, type: 'SUCCESS', category: 'Resources', title: 'Inventory Restored', message: 'Blood Bank Inventory updated. 50 units of O+ added to central stock.', time: '5h ago', iconName: 'RefreshCw', color: 'text-emerald-500', bg: 'bg-emerald-50' },
      { id: 6, type: 'INFO', category: 'Mission', title: 'New Volunteer Request', message: 'A sample volunteer applied for a demo role in Sector-02.', time: '6h ago', iconName: 'UserPlus', color: 'text-indigo-500', bg: 'bg-indigo-50' },
  ]);

  const [emergencyRequests, setEmergencyRequests] = useState(() => [
      { id: 1, type: 'AB+', volume: '5 Units', urgency: 'CRITICAL', target: 'VADODARA CIVIL HOSPITAL', sector: 'SECTOR 7 • DISPATCH NODE', status: 'Pending' },
      { id: 2, type: 'O-', volume: '8 Units', urgency: 'HIGH', target: 'AHMEDABAD CIVIL HOSPITAL', sector: 'SECTOR 2 • DISPATCH NODE', status: 'Pending' },
      { id: 3, type: 'B+', volume: '12 Units', urgency: 'MEDIUM', target: 'SURAT EMERGENCY CLINIC', sector: 'SECTOR 4 • SUPPLY NODE', status: 'Pending' },
      { id: 4, type: 'A+', volume: '3 Units', urgency: 'LOW', target: 'RAJKOT METRO HOSPITAL', sector: 'SECTOR 9 • REGIONAL NODE', status: 'Pending' }
  ]);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  useEffect(() => {
    const Papa = window.Papa;
    if (!Papa) {
      setIsLoading(false);
      return;
    }

    const load = async () => {
      try {
        const [reportsData, volunteersData, resourcesData, ngosData, bloodData] = await Promise.all([
          fetch('/community_reports_1000.csv').then(res => res.text()),
          fetch('/volunteers_final_am_pm.csv').then(res => res.text()),
          fetch('/resources_500.csv').then(res => res.text()),
          fetch('/ngos_300.csv').then(res => res.text()),
          fetch('/blood_group_3000_names.csv').then(res => res.text())
        ]);

        const parseCSV = (data, mappingFn) => {
          return new Promise((resolve) => {
            Papa.parse(data, {
              header: true,
              skipEmptyLines: true,
              complete: (result) => {
                resolve(result.data.map(mappingFn));
              }
            });
          });
        };

        const [parsedBlood, parsedReports, parsedVolunteers, parsedResources, parsedNGOs] = await Promise.all([
          parseCSV(bloodData, (row, idx) => ({
            id: (idx + 1).toString(),
            name: (row.donor_name || 'Anonymous').trim(),
            bloodGroup: (row.blood_group || '').trim(),
            city: (row.city || '').trim(),
            available: (row.availability || '').trim() === 'Available',
            lastDonation: row.last_donation_date
          })),
          parseCSV(reportsData, (row, idx) => {
            const score = parseInt(row.urgency_score) || 0;
            const areaName = (row.area_name || '').trim();
            const city = (row.city || 'Vadodara').trim();
            const coords = cityCoordinates[areaName] || cityCoordinates[city] || [22.3072 + (Math.random() - 0.5) * 0.1, 73.1812 + (Math.random() - 0.5) * 0.1];

            return {
              id: row.report_id || (1000 + idx).toString(),
              area: areaName,
              city: city,
              issue: row.issue_type,
              people: parseInt(row.people_affected) || 0,
              urgency: score >= 8 ? 'High' : score >= 5 ? 'Medium' : 'Low',
              lat: coords[0],
              lng: coords[1],
              description: row.description,
              status: 'Pending'
            };
          }),
          parseCSV(volunteersData, (row, idx) => {
            const historyCount = parseInt(row.task_history) || 0;
            return {
              id: row.volunteer_id || (idx + 1).toString(),
              name: row.name || `Agent ${idx}`,
              role: row.skill || "Generalist",
              city: row.location || "Unspecified",
              status: historyCount > 30 ? "Mission Active" : "Active",
              rating: parseFloat(row.rating_reliability) || 4.5,
              history: historyCount
            };
          }),
          parseCSV(resourcesData, (row) => ({
            id: row.resource_id,
            type: row.type,
            quantity: parseInt(row.quantity) || 0,
            location: row.location,
            expiry: row.expiry_availability
          })),
          parseCSV(ngosData, (row) => ({
            ...row,
            activeMissions: parseInt(row.activeMissions) || 0,
            members: parseInt(row.members) || 10
          }))
        ]);

        setReports(prev => {
          const backendIds = new Set(prev.map(r => r.id.toString()));
          const newCsvReports = parsedReports.filter(r => !backendIds.has(r.id.toString()) && r.lat && r.lng);
          return [...prev, ...newCsvReports];
        });

        setVolunteers(prev => {
          const backendIds = new Set(prev.map(v => v.id.toString()));
          const newCsvVolunteers = parsedVolunteers.filter(v => !backendIds.has(v.id.toString()) && v.name);
          return [...prev, ...newCsvVolunteers];
        });

        setBloodDonors(prev => {
          const backendIds = new Set(prev.map(d => d.id.toString()));
          const newCsvDonors = parsedBlood.filter(d => !backendIds.has(d.id.toString()) && d.name);
          return [...prev, ...newCsvDonors];
        });
        setResources(parsedResources.filter(res => res.type));
        setNgos(parsedNGOs.filter(n => n.name));
      } catch (error) {
        console.error("Error loading CSV data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const sharedProps = { 
    reports, setReports, 
    volunteers, setVolunteers, 
    resources, setResources, 
    ngos, setNgos, 
    bloodDonors, setBloodDonors,
    bloodInventory, setBloodInventory,
    supplyOrders, setSupplyOrders,
    notifications, setNotifications,
    emergencyRequests, setEmergencyRequests,
    cityCoordinates, isLoading
  };


  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Navigate to="/dashboard" replace />} />
        <Route path="/signup" element={<Navigate to="/dashboard" replace />} />
        <Route path="/volunteer-dashboard" element={<Navigate to="/dashboard" replace />} />

        <Route element={<Layout isSidebarOpen={isSidebarOpen} toggleSidebar={toggleSidebar} notificationsCount={notifications.length} />}>
          <Route path="/dashboard" element={<Dashboard {...sharedProps} />} />
          <Route path="/analytics" element={<AnalyticsPage {...sharedProps} />} />
          <Route path="/reports" element={<ReportsPage {...sharedProps} />} />
          <Route path="/tasks" element={<TasksPage {...sharedProps} />} />
          <Route path="/volunteers" element={<VolunteersPage {...sharedProps} />} />
          <Route path="/ngos" element={<NGOsPage {...sharedProps} />} />
          <Route path="/resources" element={<ResourcesPage {...sharedProps} />} />
          <Route path="/inventory" element={<InventoryPage {...sharedProps} />} />
          <Route path="/blood-bank" element={<BloodBankPage {...sharedProps} />} />
          <Route path="/alerts" element={<AlertsPage {...sharedProps} />} />
          <Route path="/ai-insights" element={<AIInsightsPage {...sharedProps} />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/settings" element={<SettingsPage {...sharedProps} />} />
          <Route path="/users" element={<UsersPage {...sharedProps} />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
