import { Routes } from '@angular/router';
import { ActivitiesComponent } from './features/activities/activities.component';
import { CompaniesComponent } from './features/companies/companies.component';
import { CompanyDetailComponent } from './features/companies/company-detail.component';
import { ContactsComponent } from './features/contacts/contacts.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { LeadDetailComponent } from './features/leads/lead-detail.component';
import { LeadsComponent } from './features/leads/leads.component';
import { OpportunitiesComponent } from './features/opportunities/opportunities.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'companies', component: CompaniesComponent },
  { path: 'companies/:id', component: CompanyDetailComponent },
  { path: 'contacts', component: ContactsComponent },
  { path: 'leads', component: LeadsComponent },
  { path: 'leads/:id', component: LeadDetailComponent },
  { path: 'activities', component: ActivitiesComponent },
  { path: 'opportunities', component: OpportunitiesComponent },
  { path: '**', redirectTo: 'dashboard' },
];
