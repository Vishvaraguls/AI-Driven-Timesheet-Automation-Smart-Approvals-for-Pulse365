import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TimesheetService, Timesheet } from './timesheet.service';

interface TimeEntry { projectId: string; days: { mon: number, tue: number, wed: number, thu: number, fri: number }; }
interface AppEmail { id: number; role: 'Manager' | 'Resource'; client: string; subject: string; preview: string; type: 'warning' | 'success' | 'info'; time: string; details: any; }

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private timesheetService = inject(TimesheetService);

  // App State - Added 'mobile' view
  currentView: 'hub' | 'resource' | 'manager' | 'mobile' = 'hub';
  currentClient: string = '';
  isAnalyzing: boolean = false; 
  isSubmitted: boolean = false; 
  empName: string = '';
  currentFilter: 'All' | 'Overbooked' = 'All'; 

  toastVisible: boolean = false;
  toastMessage: string = '';
  toastType: 'success' | 'error' | 'info' = 'info';

  clientProjects: { [key: string]: { id: string, isBillable: boolean }[] } = {
    'Chevron': [ { id: 'Cloud Ops Phase 2', isBillable: true }, { id: 'Legacy Support', isBillable: true }, { id: 'Internal Training', isBillable: false } ],
    'Black & Veatch': [ { id: 'WBS-9921', isBillable: true }, { id: 'WBS-8832', isBillable: false } ],
    'Phillips': [ { id: 'MRI Software Architecture', isBillable: true }, { id: 'R&D Brainstorming', isBillable: false } ]
  };

  entries: TimeEntry[] = [];
  selectedIds: Set<number> = new Set<number>();
  timesheets: Timesheet[] = [];

  // --- NEW: Mobile Email State ---
  mobileRole: 'Manager' | 'Resource' = 'Manager';
  selectedEmail: AppEmail | null = null;
  inbox: AppEmail[] = [
    { id: 1, role: 'Manager', client: 'System', subject: 'PULSE365 Engine Active', preview: 'Tenant compliance tracking is online.', type: 'info', time: '08:00 AM', details: null },
    { id: 2, role: 'Resource', client: 'System', subject: 'Welcome to PULSE365', preview: 'Your effort allocation portal is ready.', type: 'info', time: '08:00 AM', details: null }
  ];

  ngOnInit() { this.timesheets = this.timesheetService.getPendingTimesheets(); }

  get availableProjects() { return this.clientProjects[this.currentClient] || []; }
  getProjectBillability(projectId: string): boolean { const proj = this.availableProjects.find(p => p.id === projectId); return proj ? proj.isBillable : true; }
  get clientTimesheets(): Timesheet[] { return this.timesheets.filter(ts => ts.clientName === this.currentClient); }
  get filteredTimesheets(): Timesheet[] { return this.currentFilter === 'Overbooked' ? this.clientTimesheets.filter(ts => ts.totalHours > 40) : this.clientTimesheets; }
  get returnedCount(): number { return this.clientTimesheets.filter(ts => ts.status === 'Returned').length; }
  get anomalyCount(): number { return this.clientTimesheets.filter(ts => ts.status === 'Returned' && ts.aiFlag).length; }
  get burnoutRisk(): number { const total = this.clientTimesheets.length; return total === 0 ? 0 : Math.round((this.clientTimesheets.filter(ts => ts.totalHours > 40).length / total) * 100); }
  get totalHoursLogged(): number { return this.entries.reduce((sum, e) => sum + (Number(e.days.mon)||0) + (Number(e.days.tue)||0) + (Number(e.days.wed)||0) + (Number(e.days.thu)||0) + (Number(e.days.fri)||0), 0); }
  
  // Mobile Inbox Getter
  get filteredInbox(): AppEmail[] { return this.inbox.filter(e => e.role === this.mobileRole).sort((a,b) => b.id - a.id); }

  showToast(message: string, type: 'success' | 'error' | 'info' = 'info') {
    this.toastMessage = message; this.toastType = type; this.toastVisible = true;
    setTimeout(() => { this.toastVisible = false; }, 4500);
  }

  switchView(view: 'hub' | 'resource' | 'manager' | 'mobile') { 
    this.currentView = view; 
    if (view === 'hub') this.currentClient = ''; 
    this.selectedEmail = null; // Close open emails when switching views
  }
  
  selectClient(client: string) { 
    this.currentClient = client; 
    if (client === 'Chevron') this.empName = 'Sarah Smith';
    else if (client === 'Black & Veatch') this.empName = 'Marcus Johnson';
    else if (client === 'Phillips') this.empName = 'Arjun Kumar';

    this.entries = [{ projectId: this.availableProjects[0].id, days: { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0 } }]; 
    this.isSubmitted = false;
    this.currentView = 'resource'; 
  }

  addRow() { this.entries.push({ projectId: this.availableProjects[0].id, days: { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0 } }); this.isSubmitted = false; }
  removeRow(index: number) { if (this.entries.length > 1) this.entries.splice(index, 1); this.isSubmitted = false; }

  fetchAttendanceData() {
    this.entries = [ { projectId: this.availableProjects[0].id, days: { mon: 4, tue: 4, wed: 4, thu: 4, fri: 4 } }, { projectId: this.availableProjects[1]?.id || this.availableProjects[0].id, days: { mon: 4, tue: 4, wed: 4, thu: 4, fri: 4 } } ];
    this.isSubmitted = false; this.showToast("System retrieved structural punch data.", "success");
  }

  allocateProjectAI() { this.fetchAttendanceData(); this.showToast("AI scanned dependencies and mapped allocations.", "info"); }

  // --- NEW: Helper to send emails to the mobile view ---
  dispatchEmail(role: 'Manager' | 'Resource', subject: string, preview: string, type: 'warning'|'success'|'info', details: any) {
    const timeString = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    this.inbox.unshift({ id: Date.now() + Math.random(), role, client: this.currentClient, subject, preview, type, time: timeString, details });
  }

  async submitTimesheet() {
    if (this.entries.some(e => !e.projectId || !e.projectId.trim()) || this.totalHoursLogged === 0) return this.showToast("Ensure configurations are filled.", "error");
    this.isAnalyzing = true; this.isSubmitted = false;
    
    try {
      await new Promise(r => setTimeout(r, 1200));
      
      const breakdown = this.entries.map(e => ({ name: e.projectId, hours: (Number(e.days.mon)||0) + (Number(e.days.tue)||0) + (Number(e.days.wed)||0) + (Number(e.days.thu)||0) + (Number(e.days.fri)||0), isBillable: this.getProjectBillability(e.projectId) }));
      const projNames = this.entries.map(e => e.projectId).join(', ');
      
      let isApproved = false; let finalStatus = ""; let notes = ""; let exceptionType = "";

      if (this.totalHoursLogged === 40) {
          isApproved = true; finalStatus = "Approved"; notes = "System Auto-Approved (Optimal Compliance)";
      } else if (this.totalHoursLogged > 40) {
          finalStatus = "Returned"; notes = `Policy Exception: Overbooked (${this.totalHoursLogged}h)`; exceptionType = "Overbooked";
      } else {
          finalStatus = "Returned"; notes = `Policy Exception: Underbooked (${this.totalHoursLogged}h)`; exceptionType = "Underbooked";
      }
      
      const newTs = { id: Date.now(), emp: this.empName, clientName: this.currentClient, projectBreakdown: breakdown, totalHours: this.totalHoursLogged, status: finalStatus, aiFlag: !isApproved, notes: notes };
      this.timesheets.unshift(newTs);
      
      this.entries = [{ projectId: this.availableProjects[0].id, days: { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0 } }];
      this.isSubmitted = true;
      
      if (isApproved) {
          this.showToast("Allocation Auto-Approved by System Validation!", "success");
          this.dispatchEmail('Resource', 'Allocation Approved', 'Your submission met all compliance policies.', 'success', newTs);
      } else {
          this.showToast(`Allocation Rejected. Policy exception email routed to ${this.currentClient} Manager.`, "error");
          // Route email to Manager for review
          this.dispatchEmail('Manager', `Action Required: ${exceptionType}`, `${this.empName} submitted an anomalous timesheet.`, 'warning', newTs);
          // Route email to Resource noting the rejection
          this.dispatchEmail('Resource', `Submission Held: ${exceptionType}`, 'Your timesheet requires manual manager override.', 'warning', newTs);
      }
      
    } catch (e) { this.showToast("System routing error.", "error"); } finally { this.isAnalyzing = false; }
  }

  toggleSelection(id: number, e: any) { e.target.checked ? this.selectedIds.add(id) : this.selectedIds.delete(id); }
  
  bulkApprove() { 
      this.timesheets = this.timesheets.map(ts => {
          if (this.selectedIds.has(ts.id)) {
              // Trigger email to the resource letting them know the manager forced it through
              this.dispatchEmail('Resource', 'Exception Overridden', `Manager approved your ${ts.clientName} exception.`, 'success', ts);
              return { ...ts, status: "Approved", notes: "Manual Override Executed" };
          }
          return ts;
      }); 
      this.selectedIds.clear(); 
      this.showToast("Override Approved.", "success"); 
  }
}