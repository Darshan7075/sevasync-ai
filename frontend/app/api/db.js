import fs from 'fs';
import path from 'path';

const DB_FILE = path.join(process.cwd(), 'database.json');

const seedData = () => {
  const cities = ["Vadodara", "Ahmedabad", "Surat", "Mumbai", "Delhi", "Pune", "Jaipur"];
  const volunteerSkills = ["Medical", "Rescue", "Food Distribution", "Logistics", "Driving", "First Aid", "Shelter Support"];
  const vNames = [
    "Ishaan Khatter", "Amit Singh", "Arjun Kapoor", "Priya Patel", 
    "Karan Sharma", "Neha Shah", "Rahul Sharma", "Sneha Verma",
    "Vikram Rathore", "Sanya Mirza", "Kriti Sanon", "Ranbir Kapoor", 
    "Alia Bhatt", "Varun Dhawan", "Shraddha Kapoor", "Sidharth Malhotra", 
    "Sara Ali Khan", "Rishi Kumar", "Aarti Patel", "Dev Patel"
  ];

  const vLocations = ["Vadodara Central", "Ajwa Road", "Gotri Road", "Alkapuri", "Sector 10", "Karelibaug", "Waghodia Road", "Sayajigunj"];
  
  const volunteers = Array.from({length: 20}).map((_, i) => {
    const skillsCount = 2 + (i % 2);
    const skills = [];
    for(let j=0; j<skillsCount; j++) {
      const s = volunteerSkills[(i + j) % volunteerSkills.length];
      if(!skills.includes(s)) skills.push(s);
    }

    return {
      id: 101 + i,
      name: vNames[i],
      phone: `+91 98765 ${10000+i}`,
      email: `${vNames[i].toLowerCase().replace(' ', '.')}@sevasync.ai`,
      role: skills[0],
      skills: skills,
      location: `${vLocations[i % vLocations.length]}, ${cities[i % cities.length]}`,
      latitude: 22.3 + Math.random()*0.1,
      longitude: 73.1 + Math.random()*0.1,
      availability: i < 15 ? "Busy" : "Available", 
      status: i < 15 ? "On Task" : "Available",
      rating: parseFloat((4.2 + Math.random()*0.8).toFixed(1)),
      activeTasks: i < 15 ? 1 : 0,
      completedTasks: Math.floor(Math.random()*15),
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${vNames[i]}`,
      updatedAt: new Date(Date.now() - (Math.random() * 3600000)).toISOString()
    };
  });

  const issueTypes = ["Medical emergency", "Food kit needed", "Water shortage", "Blood requirement", "Shelter support", "Flood rescue help", "Elderly care support", "Women safety support", "Medicine delivery"];
  const reports = Array.from({length: 25}).map((_, i) => {
    const city = cities[i % cities.length];
    const issue = issueTypes[i % issueTypes.length];
    let priority = "Low";
    let score = 30 + Math.floor(Math.random() * 20);
    
    if (["Medical emergency", "Flood rescue help", "Blood requirement"].includes(issue)) {
      priority = "Critical"; score = 90 + Math.floor(Math.random() * 10);
    } else if (["Food kit needed", "Water shortage", "Shelter support", "Women safety support"].includes(issue)) {
      priority = "High"; score = 70 + Math.floor(Math.random() * 15);
    } else if (["Elderly care support", "Medicine delivery"].includes(issue)) {
      priority = "Medium"; score = 50 + Math.floor(Math.random() * 15);
    }

    return {
      id: i + 1,
      case_id: `CASE-${1000+i}`,
      title: issue,
      description: `Urgent ${issue.toLowerCase()} reported in ${city}. Immediate assistance needed for ${20+(i*5)} citizens.`,
      category: issue.split(' ')[0],
      location: `${["Ward 4", "Sector 2", "West Zone", "Central", "North"][i % 5]}, ${city}`,
      area: `${["Ward 4", "Sector 2", "West Zone", "Central", "North"][i % 5]}, ${city}`,
      latitude: 22.3 + Math.random()*0.05,
      longitude: 73.1 + Math.random()*0.05,
      priority,
      urgencyScore: score,
      affectedPeople: 20 + i*5,
      requiredSkills: [issue.includes("Medical") ? "Medical" : "General"],
      requiredResources: ["Standard Kit"],
      status: i < 15 ? "Assigned" : "Awaiting Assignment",
      assignedVolunteerId: i < 15 ? volunteers[i % 20].id : null,
      createdAt: new Date(Date.now() - (i*1800000)).toISOString(),
      updatedAt: new Date().toISOString()
    };
  });

  const tasks = Array.from({length: 25}).map((_, i) => {
    const isCompleted = i >= 15;
    const progress = isCompleted ? 100 : [25, 40, 60, 80][i % 4];
    const stepOptions = ["Volunteer Assigned", "Volunteer Confirmed", "Resource Dispatched", "On-site Action"];
    const stage = isCompleted ? "Completed" : stepOptions[[25, 40, 60, 80].indexOf(progress)] || "Volunteer Assigned";

    return {
      id: 2000 + i,
      reportId: reports[i].id,
      case_id: reports[i].case_id,
      volunteerId: volunteers[i % 20].id,
      volunteerIds: [volunteers[i % 20].id],
      status: isCompleted ? "Completed" : "In Progress",
      progress: progress,
      currentStep: stage,
      mission_stage: stage,
      startedAt: new Date(Date.now() - (i*3600000)).toISOString(),
      completedAt: isCompleted ? new Date().toISOString() : null,
      timeline: [
        { id: 1, timestamp: reports[i].createdAt, message: "Report Received", icon: "assignment" },
        { id: 2, timestamp: new Date(Date.now() - 1800000).toISOString(), message: "Volunteer Assigned", icon: "person_add" }
      ]
    };
  });

  const resources = [
    { id: 1, name: "Food Packets", category: "Food", totalQuantity: 1000, availableQuantity: 750, usedQuantity: 250, location: "Vadodara HQ", lowStockThreshold: 200 },
    { id: 2, name: "Water Bottles", category: "Water", totalQuantity: 3000, availableQuantity: 2200, usedQuantity: 800, location: "Vadodara HQ", lowStockThreshold: 500 },
    { id: 3, name: "First Aid Kits", category: "Medical", totalQuantity: 500, availableQuantity: 350, usedQuantity: 150, location: "Gotri Hub", lowStockThreshold: 100 },
    { id: 4, name: "Blankets", category: "Shelter", totalQuantity: 300, availableQuantity: 150, usedQuantity: 150, location: "Sayajigunj Base", lowStockThreshold: 100 },
    { id: 5, name: "Oxygen Cylinders", category: "Medical", totalQuantity: 100, availableQuantity: 12, usedQuantity: 88, location: "Gotri Hub", lowStockThreshold: 50 },
  ];

  const bloodInventory = [
    { id: 1, bloodGroup: "A+", availableUnits: 45, location: "Vadodara Civil Hospital", donorCount: 120, emergencyContact: "+91 265 2410000" },
    { id: 2, bloodGroup: "A-", availableUnits: 9, location: "Surat Trauma Center", donorCount: 45, emergencyContact: "+91 261 2410000" },
    { id: 3, bloodGroup: "B+", availableUnits: 30, location: "Ahmedabad General", donorCount: 210, emergencyContact: "+91 79 2410000" },
    { id: 4, bloodGroup: "O-", availableUnits: 4, location: "Mumbai Central", donorCount: 38, emergencyContact: "+91 22 2410000" },
  ];

  const notifications = Array.from({length: 20}).map((_, i) => ({
    id: i + 1,
    type: i % 4 === 0 ? "Critical" : "System",
    message: `Operational intelligence update #${i+1}: Tactical event recorded in Sector ${i%5 + 1}.`,
    priority: i % 4 === 0 ? "High" : "Normal",
    timestamp: new Date(Date.now() - (i*600000)).toISOString(),
    read: i > 5
  }));

  const activityLogs = [
    { id: 1, action: "BOOT", message: "Tactical Data Layer Synchronized.", timestamp: new Date(Date.now() - 3600000).toISOString(), user: "SYSTEM" },
    { id: 2, action: "REPORT_CREATED", message: "Critical medical emergency reported in Gotri.", timestamp: new Date(Date.now() - 1800000).toISOString(), user: "SYSTEM" }
  ];

  return { reports, volunteers, tasks, resources, bloodInventory, notifications, activityLogs, meta: { crisisMode: false } };
};

export const getDB = () => {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(seedData(), null, 2));
  }
  const data = fs.readFileSync(DB_FILE, 'utf-8');
  return JSON.parse(data);
};

export const saveDB = (data) => {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
};
