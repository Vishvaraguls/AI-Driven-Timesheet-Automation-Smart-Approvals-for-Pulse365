import { Injectable } from '@angular/core';

export interface Timesheet {
  id: number;
  emp: string;
  clientName: string; 
  projectBreakdown: { name: string, hours: number, isBillable: boolean }[];
  totalHours: number;
  status: string;
  aiFlag: boolean;
  notes: string;
}

@Injectable({
  providedIn: 'root'
})
export class TimesheetService {
  
  getPendingTimesheets(): Timesheet[] {
    return [
      { id: 101, emp: "Sarah Smith", clientName: "Chevron", projectBreakdown: [{name: "Cloud Ops Phase 2", hours: 40, isBillable: true}, {name: "Legacy Support", hours: 22, isBillable: true}], totalHours: 62, status: "Returned", aiFlag: true, notes: "Policy Exception: Overbooked (62h)" },
      { id: 102, emp: "David Lee", clientName: "Chevron", projectBreakdown: [{name: "Internal Training", hours: 32, isBillable: false}], totalHours: 32, status: "Returned", aiFlag: true, notes: "Policy Exception: Underbooked (32h)" },
      { id: 103, emp: "Jessica Chen", clientName: "Chevron", projectBreakdown: [{name: "UI Framework", hours: 40, isBillable: true}], totalHours: 40, status: "Approved", aiFlag: false, notes: "System Auto-Approved (Optimal Compliance)" },
      
      { id: 106, emp: "Marcus Johnson", clientName: "Black & Veatch", projectBreakdown: [{name: "WBS-9921", hours: 38, isBillable: true}], totalHours: 38, status: "Returned", aiFlag: true, notes: "Policy Exception: Underbooked (38h)" },
      { id: 107, emp: "Tom Hardy", clientName: "Black & Veatch", projectBreakdown: [{name: "WBS-8832", hours: 40, isBillable: true}], totalHours: 40, status: "Approved", aiFlag: false, notes: "System Auto-Approved (Optimal Compliance)" },
      
      { id: 105, emp: "Arjun Kumar", clientName: "Phillips", projectBreakdown: [{name: "MRI Architecture", hours: 30, isBillable: true}, {name: "R&D Brainstorming", hours: 10, isBillable: false}], totalHours: 40, status: "Approved", aiFlag: false, notes: "System Auto-Approved (Optimal Compliance)" },
      { id: 108, emp: "Priya Patel", clientName: "Phillips", projectBreakdown: [{name: "Scanner API", hours: 45, isBillable: true}], totalHours: 45, status: "Returned", aiFlag: true, notes: "Policy Exception: Overbooked (45h)" }
    ];
  }
}