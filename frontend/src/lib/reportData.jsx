export const DUMMY_REPORTS = [
  {
    id: 1,
    case_id: "REP-1001",
    issue_type: "Medical Emergency",
    description: "Senior citizen with breathing difficulties. Oxygen needed immediately.",
    area: "Gotri",
    city: "Vadodara",
    priority: "Critical",
    status: "Pending",
    peopleAffected: 1,
    assignedVolunteer: "Ishaan Khatter",
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(), // 2 hours ago
    reporter: "Rahul Sharma",
    contact: "+91 98765 43210",
    latitude: 22.31,
    longitude: 73.15
  },
  {
    id: 2,
    case_id: "REP-1002",
    issue_type: "Flood Rescue Help",
    description: "Water levels rising in low-lying residential colony. 15 families stranded.",
    area: "Ajwa Road",
    city: "Vadodara",
    priority: "Critical",
    status: "In Progress",
    peopleAffected: 45,
    assignedVolunteer: "Amit Singh",
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(), // 5 hours ago
    reporter: "Sneha Patel",
    contact: "+91 98765 12345",
    latitude: 22.32,
    longitude: 73.22
  },
  {
    id: 3,
    case_id: "REP-1003",
    issue_type: "Food Required",
    description: "Daily wage workers without food for 2 days due to lockdown conditions.",
    area: "Maninagar",
    city: "Ahmedabad",
    priority: "High",
    status: "Pending",
    peopleAffected: 25,
    assignedVolunteer: "None",
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
    reporter: "Vikram Mehta",
    contact: "+91 99887 76655",
    latitude: 23.01,
    longitude: 72.61
  },
  {
    id: 4,
    case_id: "REP-1004",
    issue_type: "Water Shortage",
    description: "Main pipeline burst. Entire society without water since morning.",
    area: "Alkapuri",
    city: "Vadodara",
    priority: "Medium",
    status: "Resolved",
    peopleAffected: 120,
    assignedVolunteer: "Priya Shah",
    createdAt: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
    reporter: "Anjali Desai",
    contact: "+91 88776 65544",
    latitude: 22.30,
    longitude: 73.17
  },
  {
    id: 5,
    case_id: "REP-1005",
    issue_type: "Blood Requirement",
    description: "O Negative blood needed for emergency surgery at Civil Hospital.",
    area: "Navrangpura",
    city: "Ahmedabad",
    priority: "Critical",
    status: "In Progress",
    peopleAffected: 1,
    assignedVolunteer: "Karan Johar",
    createdAt: new Date(Date.now() - 3600000 * 1).toISOString(),
    reporter: "Dr. Sandeep",
    contact: "+91 77665 54433",
    latitude: 23.04,
    longitude: 72.56
  }
];

// Generating 45 more reports to make it 50
const cities = ["Vadodara", "Ahmedabad", "Surat", "Rajkot", "Padra"];
const areas = ["Gotri", "Alkapuri", "Maninagar", "Navrangpura", "Makarpura", "Ajwa Road", "Karelibaug", "Atladara", "Waghodia"];
const issues = ["Medical Emergency", "Food Required", "Water Shortage", "Shelter Needed", "Blood Requirement", "Rescue Help", "Medicine Delivery", "Elderly Support", "Women Safety", "School Supplies"];
const priorities = ["Critical", "High", "Medium", "Low"];
const statuses = ["Pending", "In Progress", "Resolved"];
const volunteers = ["Ishaan Khatter", "Amit Singh", "Priya Shah", "Karan Johar", "Neha Verma", "Rahul Khanna", "Simran Kaur", "Raj Malhotra"];

for (let i = 6; i <= 50; i++) {
  const city = cities[Math.floor(Math.random() * cities.length)];
  const area = areas[Math.floor(Math.random() * areas.length)];
  const issue = issues[Math.floor(Math.random() * issues.length)];
  const priority = priorities[Math.floor(Math.random() * priorities.length)];
  const status = statuses[Math.floor(Math.random() * statuses.length)];
  const volunteer = status === "Pending" ? "None" : volunteers[Math.floor(Math.random() * volunteers.length)];
  const people = 1 + Math.floor(Math.random() * 50);
  
  DUMMY_REPORTS.push({
    id: i,
    case_id: `REP-${1000 + i}`,
    issue_type: issue,
    description: `Automated report for ${issue.toLowerCase()} in ${area}, ${city}. Immediate attention requested.`,
    area,
    city,
    priority,
    status,
    peopleAffected: people,
    assignedVolunteer: volunteer,
    createdAt: new Date(Date.now() - Math.random() * 86400000 * 7).toISOString(), // Random time in last 7 days
    reporter: "System Generated",
    contact: "+91 00000 00000",
    latitude: 22 + Math.random() * 1,
    longitude: 72 + Math.random() * 1
  });
}
