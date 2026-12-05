export type CompanyStatus = 'ACTIVE' | 'INACTIVE';
export type LeadStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'UNQUALIFIED' | 'ARCHIVED';
export type LeadRating = 'HOT' | 'WARM' | 'COLD';
export type ActivityType = 'CALL' | 'MEETING' | 'EMAIL' | 'FOLLOW_UP' | 'DEMO';
export type OpportunityStage = 'DISCOVERY' | 'PROPOSAL' | 'NEGOTIATION' | 'CLOSED_WON' | 'CLOSED_LOST';

export const COMPANY_STATUSES: CompanyStatus[] = ['ACTIVE', 'INACTIVE'];
export const LEAD_STATUSES: LeadStatus[] = ['NEW', 'CONTACTED', 'QUALIFIED', 'UNQUALIFIED', 'ARCHIVED'];
export const ACTIVITY_TYPES: ActivityType[] = ['CALL', 'MEETING', 'EMAIL', 'FOLLOW_UP', 'DEMO'];
export const OPPORTUNITY_STAGES: OpportunityStage[] = [
  'DISCOVERY',
  'PROPOSAL',
  'NEGOTIATION',
  'CLOSED_WON',
  'CLOSED_LOST',
];

export interface Company {
  companyId: number;
  companyName: string;
  industry: string;
  website: string | null;
  city: string;
  phone: string;
  status: CompanyStatus;
}

export interface CompanyRequest {
  companyName: string;
  industry: string;
  website: string | null;
  city: string;
  phone: string;
  status?: CompanyStatus;
}

export interface Contact {
  contactId: number;
  companyId: number;
  companyName: string;
  firstName: string;
  lastName: string;
  fullName: string;
  designation: string | null;
  email: string;
  phone: string;
}

export interface ContactRequest {
  companyId: number;
  firstName: string;
  lastName: string;
  designation: string | null;
  email: string;
  phone: string;
}

export interface Lead {
  leadId: number;
  leadSource: string;
  companyId: number;
  companyName: string;
  contactId: number | null;
  contactName: string | null;
  assignedTo: string;
  createdDate: string;
  status: LeadStatus;
  rating: LeadRating;
  notes: string | null;
}

export interface LeadRequest {
  leadSource: string;
  companyId: number;
  contactId: number | null;
  assignedTo: string;
  createdDate?: string;
  status?: LeadStatus;
  rating?: LeadRating;
  notes?: string | null;
}

export interface QuickLeadRequest {
  companyId?: number | null;
  newCompany?: CompanyRequest | null;
  contactId?: number | null;
  newContact?: {
    firstName: string;
    lastName: string;
    designation: string | null;
    email: string;
    phone: string;
  } | null;
  leadSource: string;
  assignedTo: string;
  createdDate?: string;
  status?: LeadStatus;
  notes?: string | null;
}

export interface Activity {
  activityId: number;
  leadId: number;
  companyName: string;
  assignedTo: string;
  activityType: ActivityType;
  subject: string;
  dueDate: string;
  completedDate: string | null;
  outcome: string | null;
  notes: string | null;
  completed: boolean;
  overdue: boolean;
}

export interface ActivityRequest {
  leadId: number;
  activityType: ActivityType;
  subject: string;
  dueDate: string;
  completedDate?: string | null;
  outcome?: string | null;
  notes?: string | null;
}

export interface ActivityCompleteRequest {
  completedDate?: string | null;
  outcome: string;
  notes?: string | null;
}

export interface Opportunity {
  opportunityId: number;
  leadId: number;
  companyName: string;
  assignedTo: string;
  opportunityName: string;
  estimatedValue: number;
  expectedCloseDate: string;
  stage: OpportunityStage;
  probability: number;
}

export interface OpportunityRequest {
  leadId: number;
  opportunityName: string;
  estimatedValue: number;
  expectedCloseDate: string;
  stage?: OpportunityStage;
  probability?: number;
}

export interface CompanyAnalyticsItem {
  companyId: number;
  companyName: string;
  leadCount: number;
  activityCount: number;
  opportunityCount: number;
  openPipelineValue: number;
  wonPipelineValue: number;
}

export interface DashboardSummary {
  totalCompanies: number;
  activeCompanies: number;
  totalContacts: number;
  totalLeads: number;
  totalActivities: number;
  pendingActivities: number;
  overdueActivities: number;
  totalOpportunities: number;
  openPipelineValue: number;
  wonPipelineValue: number;
  leadCountsByStatus: Record<string, number>;
  opportunityCountsByStage: Record<string, number>;
  pipelineValueByStage: Record<string, number>;
  upcomingAndOverdueActivities: Activity[];
  companyAnalytics: CompanyAnalyticsItem[];
}

export interface ApiErrorBody {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fieldErrors?: Record<string, string> | null;
}

export interface ParsedApiError {
  message: string;
  fieldErrors: Record<string, string>;
  status: number;
}
