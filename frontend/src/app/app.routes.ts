import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { LoginComponent } from './pages/login.component';
import { ShellComponent } from './layout/shell.component';
import { DashboardComponent } from './pages/dashboard.component';
import { PacientesComponent } from './pages/pacientes.component';
import { AgendaComponent } from './pages/agenda.component';
import { TratamentosComponent } from './pages/tratamentos.component';
import { ClinicaEquipeComponent } from './pages/clinica-equipe.component';
import { EstoqueComponent } from './pages/estoque.component';
import { AdminComponent } from './pages/admin.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'pacientes', component: PacientesComponent },
      { path: 'agenda', component: AgendaComponent },
      { path: 'tratamentos', component: TratamentosComponent },
      { path: 'clinica-equipe', component: ClinicaEquipeComponent },
      { path: 'estoque', component: EstoqueComponent },
      { path: 'admin', component: AdminComponent }
    ]
  },
  { path: '**', redirectTo: '' }
];
