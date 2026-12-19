import { DUMMY_REPORTS } from './reportData';

// This is a singleton to manage reports in-memory for the demo
// In a real app, this would be handled by the API/Database
class ReportService {
  constructor() {
    this.reports = [...DUMMY_REPORTS];
  }

  getReports() {
    return this.reports;
  }

  getReportById(id) {
    return this.reports.find(r => r.id === parseInt(id));
  }

  getStats() {
    const total = this.reports.length;
    const critical = this.reports.filter(r => r.priority === 'Critical').length;
    const pending = this.reports.filter(r => r.status === 'Pending').length;
    const resolved = this.reports.filter(r => r.status === 'Resolved').length;
    const volunteers = new Set(this.reports.filter(r => r.assignedVolunteer !== 'None').map(r => r.assignedVolunteer)).size;
    
    return {
      totalReports: total,
      criticalReports: critical,
      pendingReports: pending,
      resolvedReports: resolved,
      avgResponseTime: "4.8 min",
      volunteersAssigned: volunteers
    };
  }

  updateReportStatus(id, status) {
    const index = this.reports.findIndex(r => r.id === parseInt(id));
    if (index !== -1) {
      this.reports[index].status = status;
      return this.reports[index];
    }
    return null;
  }

  assignVolunteer(id, volunteerName) {
    const index = this.reports.findIndex(r => r.id === parseInt(id));
    if (index !== -1) {
      this.reports[index].assignedVolunteer = volunteerName;
      if (this.reports[index].status === 'Pending' || this.reports[index].status === 'Open') {
        this.reports[index].status = 'In Progress';
      }
      return this.reports[index];
    }
    return null;
  }

  getSummary(id) {
    const report = this.getReportById(id);
    if (!report) return null;
    return `AI Summary for Case ${report.case_id}: This is a ${report.priority} priority ${report.issue_type} incident in ${report.area}, ${report.city}. Currently ${report.status}, affecting ${report.peopleAffected || report.people_affected} people. Recommendation: Immediate response and resource allocation.`;
  }
}

export const reportService = new ReportService();
