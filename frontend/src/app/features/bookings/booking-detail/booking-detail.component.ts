import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BookingService } from '@core/services/booking.service';
import { PaymentService } from '@core/services/payment.service';

@Component({
  selector: 'app-booking-detail',
  templateUrl: './booking-detail.component.html',
  styleUrls: ['./booking-detail.component.css']
})
export class BookingDetailComponent implements OnInit {
  booking: any;
  loading = false;
  errorMessage = '';
  showCancelModal = false;
  cancelReason = '';
  isCancelling = false;
  successMessage = '';

  constructor(
    private bookingService: BookingService,
    private paymentService: PaymentService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    const bookingId = this.route.snapshot.paramMap.get('id');
    if (bookingId) {
      this.loadBooking(bookingId);
    }
  }

  loadBooking(id: string): void {
    this.loading = true;
    this.bookingService.getBooking(id).subscribe({
      next: (response) => {
        this.booking = response.data;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Failed to load booking';
        this.loading = false;
      }
    });
  }

  initiatePayment(): void {
    this.paymentService.createPaymentOrder(this.booking._id).subscribe({
      next: (response) => {
        // Razorpay integration would happen here
        alert('Payment gateway integration coming soon');
      },
      error: (error) => {
        alert(error.error?.message || 'Payment initiation failed');
      }
    });
  }

  cancelBooking(): void {
    if (this.isCancelling) return;
    if (!this.cancelReason || this.cancelReason.trim().length === 0) {
      this.showError('Please provide a cancellation reason');
      return;
    }

    this.isCancelling = true;

    this.bookingService.cancelBooking(this.booking._id, this.cancelReason).subscribe({
      next: (response) => {
        this.showSuccess('Booking cancelled successfully');
        // Optimistically update UI without navigating away
        if (this.booking) {
          this.booking.bookingStatus = 'cancelled';
        }
        this.showCancelModal = false;
        this.isCancelling = false;
      },
      error: (error) => {
        this.showError(error.error?.message || 'Cancellation failed');
        this.isCancelling = false;
      }
    });
  }

  showSuccess(message: string): void {
    this.successMessage = message;
    setTimeout(() => (this.successMessage = ''), 4000);
  }

  showError(message: string): void {
    this.errorMessage = message;
    setTimeout(() => (this.errorMessage = ''), 4000);
  }

  navigateToBookings(): void {
    this.router.navigate(['/bookings']);
  }
}
