/**
 * Mock API Layer for SevaSyncAI Dashboard
 * Handles state and data for the Command Center
 */

// Initial Data
const INITIAL_STATS = {
  people_helped: 1420,
  active_cases: 68,
  missions_completed: 367,
  resources_used: 1250,
  avg_response_time: "32m"
};

const INITIAL_INVENTORY = [
  { id: 'food', name: 'Food Packets', current: 2450, max: 5000, unit: 'pkts', color: 'bg-orange-500' },
  { id: 'water', name: 'Water Stock', current: 8750, max: 15000, unit: 'Ltrs', color: 'bg-blue-500' },
  { id: 'medical', name: 'Medical Kits', current: 1240, max: 2000, unit: 'kits', color: 'bg-emerald-500' },
  { id: 'shelter', name: 'Shelter Kits', current: 780, max: 1500, unit: 'kits', color: 'bg-teal-500' },
  { id: 'blood', name: 'Blood Units', current: 350, max: 800, unit: 'units', color: 'bg-red-500' },
];

const INITIAL_MISSIONS = [
  { id: 'M-1024', name: 'Medical Emergency', location: 'Navrangpura, Ahmedabad', priority: 'Critical', status: 'Unassigned', cases: 8, eta: '28 min', volunteers: 0, maxVols: 2, type: 'Medical' },
  { id: 'M-1025', name: 'Food Supply Need', location: 'Maninagar, Ahmedabad', priority: 'High', status: 'Unassigned', cases: 15, eta: '45 min', volunteers: 0, maxVols: 3, type: 'Food' },
  { id: 'M-1026', name: 'Water Shortage', location: 'Vadiwadi, Vadodara', priority: 'High', status: 'Unassigned', cases: 12, eta: '52 min', volunteers: 0, maxVols: 2, type: 'Water' },
  { id: 'M-1027', name: 'Shelter Needed', location: 'Makarpura, Vadodara', priority: 'Medium', status: 'Unassigned', cases: 6, eta: '1h 15m', volunteers: 0, maxVols: 2, type: 'Shelter' },
  { id: 'M-1028', name: 'Blood Requirement', location: 'Gotri, Vadodara', priority: 'Critical', status: 'Unassigned', cases: 3, eta: '20 min', volunteers: 0, maxVols: 2, type: 'Blood' },
  { id: 'M-1029', name: 'Rescue Support', location: 'Ajwa Road, Vadodara', priority: 'Critical', status: 'Unassigned', cases: 5, eta: '15 min', volunteers: 0, maxVols: 4, type: 'Rescue' },
  { id: 'M-1030', name: 'Medicine Delivery', location: 'Alkapuri, Vadodara', priority: 'High', status: 'Unassigned', cases: 4, eta: '30 min', volunteers: 0, maxVols: 1, type: 'Medical' },
  // Adding more dummy missions to reach 25
  ...Array.from({ length: 18 }, (_, i) => ({
    id: `M-10${31+i}`,
    name: ['Shelter Support', 'Food Distribution', 'Medical Checkup', 'Water Tanker Deployment'][i % 4],
    location: ['Surat', 'Rajkot', 'Padra', 'Anand', 'Nadiad'][i % 5],
    priority: ['Medium', 'Low', 'High'][i % 3],
    status: 'Unassigned',
    cases: Math.floor(Math.random() * 10) + 1,
    eta: `${Math.floor(Math.random() * 60) + 10} min`,
    volunteers: 0,
    maxVols: Math.floor(Math.random() * 3) + 1,
    type: ['Shelter', 'Food', 'Medical', 'Water'][i % 4]
  }))
];

const INITIAL_VOLUNTEERS = [
  { id: 'V-001', name: 'Rahul Sharma', role: 'Medical Specialist', distance: '2.1 km', status: 'Available', rating: 4.8, avatar: 'RS' },
  { id: 'V-002', name: 'Priya Patel', role: 'Food Coordinator', distance: '3.4 km', status: 'Available', rating: 4.7, avatar: 'PP' },
  { id: 'V-003', name: 'Karan Singh', role: 'Rescue Expert', distance: '1.8 km', status: 'Available', rating: 4.9, avatar: 'KS' },
  { id: 'V-004', name: 'Meera Joshi', role: 'Shelter Coordinator', distance: '5.2 km', status: 'Busy', rating: 4.5, avatar: 'MJ' },
  { id: 'V-005', name: 'Aarav Mehta', role: 'Water Specialist', distance: '2.8 km', status: 'Available', rating: 4.6, avatar: 'AM' },
  { id: 'V-006', name: 'Nisha Shah', role: 'Nurse Volunteer', distance: '4.1 km', status: 'Available', rating: 4.9, avatar: 'NS' },
  // Adding more dummy volunteers to reach 30
  ...Array.from({ length: 24 }, (_, i) => ({
    id: `V-0${i + 10}`,
    name: ['Amit Verma', 'Sneha Gupta', 'Rohan Das', 'Anjali Rao'][i % 4],
    role: ['General Volunteer', 'First Aid Responder', 'Logistics Expert'][i % 3],
    distance: `${(Math.random() * 10).toFixed(1)} km`,
    status: Math.random() > 0.2 ? 'Available' : 'Busy',
    rating: (Math.random() * (5 - 4) + 4).toFixed(1),
    avatar: 'AV'
  }))
];

const INITIAL_ACTIVITIES = [
  { id: 1, type: 'volunteer', message: 'Rahul Sharma assigned to Medical Emergency', location: 'Navrangpura, Ahmedabad', time: '2 min ago', icon: 'person_add', color: 'text-blue-500' },
  { id: 2, type: 'resource', message: 'Resources dispatched to Vadiwadi', location: 'Water supply • 2,000 L', time: '8 min ago', icon: 'local_shipping', color: 'text-orange-500' },
  { id: 3, type: 'food', message: 'Food packets delivered to Maninagar', location: '150 packets delivered successfully', time: '15 min ago', icon: 'restaurant', color: 'text-emerald-500' },
  { id: 4, type: 'shelter', message: 'Emergency shelter setup completed', location: 'Makarpura, Vadodara', time: '28 min ago', icon: 'home', color: 'text-teal-500' },
  { id: 5, type: 'blood', message: 'Blood units collected', location: 'Gotri, Vadodara • 20 units', time: '45 min ago', icon: 'bloodtype', color: 'text-red-500' },
  ...Array.from({ length: 35 }, (_, i) => ({
    id: i + 6,
    type: 'general',
    message: 'System maintenance check completed',
    location: 'Global Sector',
    time: `${i + 1}h ago`,
    icon: 'check_circle',
    color: 'text-slate-400'
  }))
];

const INITIAL_LOGS = [
  { id: 1, time: '12:45:21', type: 'VOLUNTEER', message: 'Rahul Sharma assigned to Medical Emergency #CAS-1024', sub: 'Navrangpura, Ahmedabad', color: 'bg-emerald-500' },
  { id: 2, time: '12:42:10', type: 'RESOURCE', message: 'Water resources dispatched to Vadiwadi', sub: '2,000 Liters • Truck #GJ-01-AB-1234', color: 'bg-orange-500' },
  { id: 3, time: '12:38:45', type: 'AI INSIGHT', message: 'High medical activity detected in Navrangpura area', sub: '8 cases detected • Confidence: 92%', color: 'bg-blue-500' },
  { id: 4, time: '12:35:12', type: 'TASK', message: 'Food supply delivered to Maninagar', sub: '150 packets • 75 people helped', color: 'bg-emerald-600' },
  { id: 5, time: '12:30:05', type: 'CRISIS', message: 'System normal • All operations running smoothly', sub: 'No critical alerts', color: 'bg-red-500' },
  ...Array.from({ length: 45 }, (_, i) => ({
    id: i + 6,
    time: '11:20:00',
    type: 'SYSTEM',
    message: 'Periodic data synchronization completed',
    sub: 'All nodes active',
    color: 'bg-slate-500'
  }))
];

const INITIAL_AI_INSIGHTS = [
  { id: 1, type: 'CRITICAL', title: 'Medical surge in Navrangpura', desc: '8 cases detected • Nearest volunteer 2.1km away', confidence: 94, color: 'text-red-500', bg: 'bg-red-500' },
  { id: 2, type: 'HIGH', title: 'Water shortage in Vadiwadi', desc: '12 reports • Supply low in this area', confidence: 89, color: 'text-orange-500', bg: 'bg-orange-500' },
  { id: 3, type: 'MEDIUM', title: 'Shelter required in Makarpura', desc: '5 families affected • Immediate attention', confidence: 78, color: 'text-blue-500', bg: 'bg-blue-500' },
];

// Helper to persist state in memory (or localStorage for persistence across reloads)
let state = {
  stats: { ...INITIAL_STATS },
  inventory: [ ...INITIAL_INVENTORY ],
  missions: [ ...INITIAL_MISSIONS ],
  volunteers: [ ...INITIAL_VOLUNTEERS ],
  activities: [ ...INITIAL_ACTIVITIES ],
  logs: [ ...INITIAL_LOGS ],
  insights: [ ...INITIAL_AI_INSIGHTS ]
};

export const mockApi = {
  getDashboardStats: () => Promise.resolve(state.stats),
  getMissions: () => Promise.resolve(state.missions),
  getVolunteers: () => Promise.resolve(state.volunteers),
  getInventory: () => Promise.resolve(state.inventory),
  getAIInsights: () => Promise.resolve(state.insights),
  getRecentActivities: () => Promise.resolve(state.activities),
  getCommandLogs: () => Promise.resolve(state.logs),

  assignVolunteer: (missionId, volunteerId) => {
    const missionIndex = state.missions.findIndex(m => m.id === missionId);
    if (missionIndex > -1) {
      state.missions[missionIndex].status = 'Assigned';
      state.missions[missionIndex].volunteers += 1;
      
      const volunteer = state.volunteers.find(v => v.id === volunteerId) || { name: 'Assigned Volunteer' };
      
      // Update logs and activities
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      
      state.logs.unshift({
        id: Date.now(),
        time: timeStr,
        type: 'VOLUNTEER',
        message: `${volunteer.name} assigned to mission ${missionId}`,
        sub: state.missions[missionIndex].location,
        color: 'bg-emerald-500'
      });

      state.activities.unshift({
        id: Date.now(),
        type: 'volunteer',
        message: `${volunteer.name} assigned to ${state.missions[missionIndex].name}`,
        location: state.missions[missionIndex].location,
        time: 'Just now',
        icon: 'person_add',
        color: 'text-blue-500'
      });
    }
    return Promise.resolve(state);
  },

  dispatchResources: (missionId, resourceType) => {
    const missionIndex = state.missions.findIndex(m => m.id === missionId);
    if (missionIndex > -1) {
      state.missions[missionIndex].status = 'Dispatched';
      
      // Find matching inventory
      const invIndex = state.inventory.findIndex(inv => inv.id === (resourceType || state.missions[missionIndex].type.toLowerCase()));
      if (invIndex > -1) {
        state.inventory[invIndex].current = Math.max(0, state.inventory[invIndex].current - 50);
      }
      
      // Update logs and activities
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      
      state.logs.unshift({
        id: Date.now(),
        time: timeStr,
        type: 'RESOURCE',
        message: `Resources dispatched for mission ${missionId}`,
        sub: `Quantity updated in ${state.inventory[invIndex]?.name || 'Inventory'}`,
        color: 'bg-orange-500'
      });

      state.activities.unshift({
        id: Date.now(),
        type: 'resource',
        message: `Resources dispatched to ${state.missions[missionIndex].location}`,
        location: `${state.missions[missionIndex].type} Support`,
        time: 'Just now',
        icon: 'local_shipping',
        color: 'text-orange-500'
      });
    }
    return Promise.resolve(state);
  }
};
