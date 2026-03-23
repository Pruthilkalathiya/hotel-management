import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-admin',
  template: `
    <div class="admin-container">
      <router-outlet></router-outlet>
    </div>
  `,
  styles: [`
    .admin-container {
      min-height: 100vh;
      padding: 20px;
    }
  `]
})
export class AdminComponent implements OnInit {
  constructor(private router: Router) {
    console.log('✓ Admin wrapper component loaded');
  }

  ngOnInit(): void {
    // Redirect to dashboard on component init if not already on a child route
    this.ensureDashboardIsActive();

    // Listen to route changes and ensure we stay on valid routes
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        const url = event.urlAfterRedirects;
        console.log('Current URL:', url);
        
        // If we're on /admin or /admin/, redirect to dashboard
        if (url === '/admin' || url === '/admin/') {
          console.log('Redirecting from root admin path to dashboard');
          this.router.navigate(['/admin/dashboard']);
        }
      });
  }

  private ensureDashboardIsActive(): void {
    // Get the current URL
    const currentUrl = this.router.url;
    console.log('Admin component URL check:', currentUrl);
    
    if (currentUrl === '/admin' || currentUrl === '/admin/') {
      console.log('Redirecting to admin dashboard from ngOnInit');
      setTimeout(() => {
        this.router.navigate(['/admin/dashboard']);
      }, 0);
    }
  }
}
