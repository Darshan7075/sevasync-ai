import { AxiosError } from 'axios';
import {
  communityReports,
  volunteers as sampleVolunteers,
  resources as sampleResources,
} from '../data/mockData.js';

const clone = (value) => JSON.parse(JSON.stringify(value));

const store = {
  reports: clone(communityReports).map((report) => ({ ...report, status: report.status || 'Pending' })),
  volunteers: clone(sampleVolunteers).map((volunteer) => ({
    ...volunteer,
    skill: volunteer.role,
    location: volunteer.city,
    availability: volunteer.status,
    rating: volunteer.rating || 4.8,
    tasks_completed: volunteer.history || 0,
  })),
  resources: clone(sampleResources).map((resource) => ({ ...resource, status: 'Available' })),
  settings: [
    { key: 'platformName', value: 'SevaSync AI' },
    { key: 'hubRegion', value: 'Western Gujarat Node' },
    { key: 'triageSensitivity', value: 'High' },
    { key: 'autoAllocation', value: 'true' },
    { key: 'encryption', value: 'Enabled' },
    { key: 'ipCloaking', value: 'Active' },
    { key: 'biometricOverride', value: 'Standby' },
  ],
  bloodInventory: [
    { blood_group: 'A+', units_available: 18 },
    { blood_group: 'A-', units_available: 7 },
    { blood_group: 'B+', units_available: 14 },
    { blood_group: 'B-', units_available: 5 },
    { blood_group: 'O+', units_available: 24 },
    { blood_group: 'O-', units_available: 9 },
    { blood_group: 'AB+', units_available: 11 },
    { blood_group: 'AB-', units_available: 4 },
  ],
  donors: [
    { id: 'demo-donor-1', name: 'Aarav Patel', bloodGroup: 'O+', city: 'Ahmedabad', available: true },
    { id: 'demo-donor-2', name: 'Mira Shah', bloodGroup: 'A-', city: 'Surat', available: true },
    { id: 'demo-donor-3', name: 'Ishaan Mehta', bloodGroup: 'B+', city: 'Vadodara', available: false },
    { id: 'demo-donor-4', name: 'Anaya Desai', bloodGroup: 'AB+', city: 'Rajkot', available: true },
  ],
};

const respond = (config, data, status = 200) => ({
  data: clone(data),
  status,
  statusText: status === 200 ? 'OK' : 'Created',
  headers: {},
  config,
  request: null,
});

const reject = (config, status, detail) => {
  const response = respond(config, { detail }, status);
  throw new AxiosError(detail, 'ERR_BAD_REQUEST', config, null, response);
};

const parseBody = (data) => {
  if (!data) return {};
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch (error) {
      throw new Error('Invalid request body for local demo adapter.');
    }
  }
  return data;
};

const makeId = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

const allocations = [
  { city: 'Ahmedabad', category: 'Food', resource_type: 'Food Packages', available_units: 120, estimated_demand_units: 180 },
  { city: 'Surat', category: 'Medical', resource_type: 'Medical Kits', available_units: 75, estimated_demand_units: 60 },
  { city: 'Vadodara', category: 'Water', resource_type: 'Water Pallets', available_units: 42, estimated_demand_units: 90 },
  { city: 'Rajkot', category: 'Shelter', resource_type: 'Shelter Kits', available_units: 95, estimated_demand_units: 70 },
  { city: 'Navsari', category: 'Food', resource_type: 'Food Packages', available_units: 36, estimated_demand_units: 55 },
];

const allocateResources = (params = {}) => {
  const rows = allocations
    .filter((row) => !params.city_filter || row.city === params.city_filter)
    .filter((row) => !params.category_filter || row.category === params.category_filter)
    .map((row) => {
      const coverage = row.available_units / row.estimated_demand_units;
      return {
        ...row,
        coverage_ratio: Number(coverage.toFixed(2)),
        status: coverage < 0.8 ? 'Shortage' : coverage < 1.2 ? 'Low Buffer' : 'Adequate',
      };
    });
  return {
    summary: {
      shortages: rows.filter((row) => row.status === 'Shortage').length,
      low_buffer: rows.filter((row) => row.status === 'Low Buffer').length,
      adequate: rows.filter((row) => row.status === 'Adequate').length,
    },
    allocations: rows,
    forecasting_disclaimer: 'Illustrative demo estimates only; not live inventory or operational advice.',
  };
};

const createDemoResponse = (config, method, path, body, searchParams) => {
  if (path === '/users/login' || path === '/users/signup' || path === '/users/me') {
    reject(config, 401, 'Authentication is disabled in the public demo.');
  }

  if (method === 'get' && path === '/settings') return respond(config, store.settings);
  if (method === 'get' && path === '/reports') return respond(config, store.reports);
  if (method === 'get' && path === '/volunteers') return respond(config, store.volunteers);
  if (method === 'get' && path === '/resources') return respond(config, store.resources);
  if (method === 'get' && path === '/blood/donors') return respond(config, store.donors);
  if (method === 'get' && path === '/blood/inventory') return respond(config, store.bloodInventory);
  if (method === 'get' && path === '/users') return respond(config, []);

  if (path === '/api/ai/status' && method === 'get') {
    return respond(config, {
      engines: {
        urgency_ml: 'local_fallback',
        text_classifier_ml: 'local_fallback',
        volunteer_matching: 'local_fallback',
        resource_allocation: 'local_fallback',
        assistant_provider: 'local_fallback',
      },
    });
  }

  if (path === '/api/ai/predict-resources' && method === 'post') {
    return respond(config, allocateResources(body));
  }

  if (path === '/api/ai/predict-urgency' && method === 'post') {
    const level = Number(body.people_affected) >= 70 || body.vulnerable_group === 'Children'
      ? 'High'
      : Number(body.people_affected) >= 30 ? 'Medium' : 'Low';
    return respond(config, {
      predicted_urgency_level: level,
      confidence: 0.82,
      factors_used: {
        issue_type: body.issue_type,
        area_name: body.area_name,
        people_affected: body.people_affected,
        vulnerable_group: body.vulnerable_group,
      },
      top_contributing_factors: ['Affected population', 'Reported issue type', 'Vulnerable group'],
      disclaimer: 'Rule-based demo estimate only. It is not a trained model prediction or emergency triage.',
    });
  }

  if (path === '/api/ai/classify-report' && method === 'post') {
    const text = String(body.description || '').toLowerCase();
    const category = ['medical', 'food', 'water', 'shelter', 'education']
      .find((item) => text.includes(item)) || body.reported_issue_type || 'General';
    const mismatch = category.toLowerCase() !== String(body.reported_issue_type || '').toLowerCase();
    return respond(config, {
      predicted_category: category,
      confidence: 0.78,
      mismatch_detected: mismatch,
      mismatch_reason: mismatch ? `The sample text suggests ${category}.` : 'The sample category matches the description.',
      disclaimer: 'Rule-based demo classification only; verify reports with a coordinator.',
    });
  }

  if (path === '/api/ai/match-volunteers' && method === 'post') {
    const matching = store.volunteers
      .filter((volunteer) => !body.location || volunteer.location === body.location)
      .slice(0, Number(body.top_k) || 5)
      .map((volunteer, index) => ({
        volunteer_id: volunteer.id,
        match_score: 94 - index * 6,
        skill: volunteer.skill,
        location: volunteer.location,
        available_hours_per_day: 4 + index,
        transport: 'Demo data',
        rating_reliability: volunteer.rating,
        reasons: ['Matches the selected demo location', 'Sample volunteer record'],
        missing_skills: [],
        conflicts_or_warnings: [],
      }));
    return respond(config, { total_evaluated: store.volunteers.length, matches: matching });
  }

  if (path === '/api/ai/assistant' && method === 'post') {
    return respond(config, {
      reply: `This public demo contains ${store.reports.length} sample reports, ${store.volunteers.length} sample volunteers, and ${store.resources.length} sample resource records. No live organization data is connected.`,
      provider: 'Local demo response',
      data_sources_used: ['bundled demo fixtures'],
      disclaimer: 'This is a fixed demo response, not a live AI answer.',
    });
  }

  if (path === '/chat' && method === 'post') {
    return respond(config, {
      reply: 'This is a sample response in the public demo. No live records were queried.',
    });
  }

  if (path === '/reports' && method === 'post') {
    const report = { ...body, id: makeId('demo-report'), status: body.status || 'Pending' };
    store.reports.unshift(report);
    return respond(config, report, 201);
  }

  const reportStatus = path.match(/^\/reports\/([^/]+)\/status$/);
  if (reportStatus && method === 'patch') {
    const report = store.reports.find((item) => String(item.id) === reportStatus[1]);
    if (report) report.status = searchParams.get('status') || body.status || report.status;
    return respond(config, report || { id: reportStatus[1], status: searchParams.get('status') });
  }
  const reportId = path.match(/^\/reports\/([^/]+)$/);
  if (reportId && method === 'delete') {
    store.reports = store.reports.filter((item) => String(item.id) !== reportId[1]);
    return respond(config, { deleted: true });
  }

  if (path === '/resources' && method === 'post') {
    const resource = { ...body, id: makeId('demo-resource') };
    store.resources.unshift(resource);
    return respond(config, resource, 201);
  }
  const resourceAction = path.match(/^\/resources\/([^/]+)\/(restock|dispatch)$/);
  if (resourceAction && method === 'patch') {
    const resource = store.resources.find((item) => String(item.id) === resourceAction[1]);
    const quantity = Number(searchParams.get('quantity')) || 0;
    if (resource) {
      resource.quantity = Math.max(0, Number(resource.quantity) + (resourceAction[2] === 'restock' ? quantity : -quantity));
    }
    return respond(config, resource || { id: resourceAction[1] });
  }

  if (path === '/volunteers' && method === 'post') {
    const volunteer = {
      ...body,
      id: makeId('demo-volunteer'),
      rating: Number(body.rating) || 4.8,
      tasks_completed: 0,
    };
    store.volunteers.unshift(volunteer);
    return respond(config, volunteer, 201);
  }
  const volunteerProfile = path.match(/^\/volunteers\/([^/]+)$/);
  if (volunteerProfile && method === 'put') {
    const volunteer = store.volunteers.find((item) => String(item.id) === volunteerProfile[1]);
    if (volunteer) Object.assign(volunteer, body);
    return respond(config, volunteer || { id: volunteerProfile[1], ...body });
  }
  const assignment = path.match(/^\/assign\/([^/]+)\/([^/]+)$/);
  if (assignment && method === 'post') {
    const report = store.reports.find((item) => String(item.id) === assignment[1]);
    if (report) report.assignedVolunteerId = assignment[2];
    return respond(config, { assigned: true, demoOnly: true });
  }

  if (/^\/blood\/donate\/[^/]+$/.test(path) && method === 'post') {
    const units = Number(searchParams.get('units')) || 0;
    const donorId = path.split('/').pop();
    const donor = store.donors.find((item) => item.id === donorId);
    const inventory = store.bloodInventory.find((item) => item.blood_group === donor?.bloodGroup);
    if (inventory) inventory.units_available += units;
    return respond(config, { new_total: inventory?.units_available || units, demoOnly: true });
  }

  if (path === '/settings' && ['post', 'put', 'patch'].includes(method)) {
    const setting = store.settings.find((item) => item.key === body.key);
    if (setting) setting.value = body.value;
    else store.settings.push({ key: body.key, value: body.value });
    return respond(config, { ...body, demoOnly: true });
  }

  const userAction = path.match(/^\/users\/([^/]+)\/(status|role)$/);
  if (userAction && ['patch', 'put'].includes(method)) return respond(config, { id: userAction[1], ...body, demoOnly: true });
  if (/^\/users\/[^/]+$/.test(path) && method === 'delete') return respond(config, { deleted: true, demoOnly: true });

  reject(config, 501, `This operation is not available in the public demo: ${method.toUpperCase()} ${path}`);
};

export const demoApiAdapter = async (config) => {
  let url;
  try {
    url = new URL(config.url, config.baseURL);
  } catch (error) {
    reject(config, 400, 'Invalid URL in local demo request.');
  }

  const method = (config.method || 'get').toLowerCase();
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const body = parseBody(config.data);
  return createDemoResponse(config, method, path, body, url.searchParams);
};
