import { Routes } from '@angular/router';
import { ResumeComponent } from './pages/resume/resume.component';

export const routes: Routes = [
  { path: '', component: ResumeComponent },
  {
    path: 'portfolio',
    loadComponent: () =>
      import('./pages/portfolio/portfolio.component').then(({ PortfolioComponent }) => PortfolioComponent),
  },
  { path: '**', redirectTo: '' },
];
