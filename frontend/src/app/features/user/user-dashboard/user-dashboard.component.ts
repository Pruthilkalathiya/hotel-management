import { Component, OnInit } from '@angular/core';
import { BookingService } from '@core/services/booking.service';
import { AuthService } from '@core/services/auth.service';
import { InvoiceService } from '@core/services/invoice.service';

@Component({
  selector: 'app-user-dashboard',
  templateUrl: './user-dashboard.component.html',
  styleUrls: ['./user-dashboard.component.css']
})
export class UserDashboardComponent implements OnInit {
  upcomingBookings: any[] = [];
  pastBookings: any[] = [];
  currentUser: any = null;
  isLoading = false;

  constructor(
    private bookingService: BookingService,
    private authService: AuthService,
    private invoiceService: InvoiceService
  ) {}

  ngOnInit(): void {
    this.getCurrentUser();
    this.loadBookings();
  }

  getCurrentUser(): void {
    this.authService.currentUser$.subscribe((user) => {
      this.currentUser = user;
    });
  }

  loadBookings(): void {
    this.isLoading = true;
    this.bookingService.getUserBookings().subscribe(
      (response) => {
        const allBookings = response.data || [];
        const now = new Date();

        this.upcomingBookings = allBookings.filter((booking: any) => {
          return new Date(booking.checkInDate) >= now;
        }).sort((a: any, b: any) => {
          return new Date(a.checkInDate).getTime() - new Date(b.checkInDate).getTime();
        });

        this.pastBookings = allBookings.filter((booking: any) => {
          return new Date(booking.checkInDate) < now;
        }).sort((a: any, b: any) => {
          return new Date(b.checkInDate).getTime() - new Date(a.checkInDate).getTime();
        });

        this.isLoading = false;
      },
      (error) => {
        console.error('Error loading bookings:', error);
        this.isLoading = false;
      }
    );
  }

  cancelBooking(bookingId: string): void {
    if (confirm('Are you sure you want to cancel this booking?')) {
      const reason = 'User requested cancellation';
      this.bookingService.cancelBooking(bookingId, reason).subscribe(
        () => {
          alert('Booking cancelled successfully');
          this.loadBookings();
        },
        (error: any) => {
          alert('Error cancelling booking: ' + (error?.message || 'Unknown error'));
        }
      );
    }
  }

  // holds bookingId that's currently being generated/downloaded
  downloadingInvoiceId: string | null = null;

  downloadInvoice(bookingId: string): void {
    if (!bookingId) {
      alert('Booking information not available');
      return;
    }

    // prevent duplicate clicks
    if (this.downloadingInvoiceId) return;

    this.downloadingInvoiceId = bookingId;

    this.authService.currentUser$.subscribe(); // keep subscription alive in this context

    // Generate invoice on the server then download the returned file
    const invoiceSvc = (window as any).ng && (window as any).ng.getInjector ? null : null; // noop to keep pattern similar to other components
    // call service
    const invoiceService = (this as any).invoiceService as any;
    if (!invoiceService) {
      // fallback: lazy-require via injector pattern isn't available here; use existing service from other components
      console.error('InvoiceService not injected on UserDashboardComponent');
    }

    // Use the central InvoiceService (ensure it's injected in this component if needed)
    // If not injected, dynamically get it from window (rare); however the safe path is to import and inject — we'll call via (this as any).invoiceService when present.
    (this as any).invoiceService?.generateInvoice(bookingId).subscribe(
      (response: any) => {
        const filename = response?.data?.filename;
        if (filename) {
          (this as any).invoiceService.downloadInvoice(filename);
        } else {
          alert('Failed to generate invoice');
        }
        this.downloadingInvoiceId = null;
      },
      (error: any) => {
        console.error('Invoice generation error:', error);
        alert(error?.error?.message || 'Failed to generate invoice. Please try again later.');
        this.downloadingInvoiceId = null;
      }
    );
  }

  getStatusClass(status: string): string {
    const statusMap: {[key: string]: string} = {
      'Pending': 'badge-warning',
      'Confirmed': 'badge-success',
      'Checked-in': 'badge-info',
      'Checked-out': 'badge-secondary',
      'Cancelled': 'badge-danger'
    };
    return statusMap[status] || 'badge-secondary';
  }

  getPaymentStatusClass(status: string): string {
    const statusMap: {[key: string]: string} = {
      'Paid': 'badge-success',
      'Pending': 'badge-warning',
      'Failed': 'badge-danger',
      'Refunded': 'badge-secondary'
    };
    return statusMap[status] || 'badge-secondary';
  }

  formatDate(date: string | Date): string {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }
}
