import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';

declare var Razorpay: any;

@Component({
  selector: 'app-booking-payment',
  templateUrl: './booking-payment.component.html',
  styleUrls: ['./booking-payment.component.css']
})
export class BookingPaymentComponent implements OnInit {
  bookingId: string = '';
  booking: any = null;
  loading = false;
  processing = false;
  errorMessage = '';

  private API_URL = 'http://localhost:5000/api';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.bookingId = this.route.snapshot.paramMap.get('bookingId') || '';
    this.loadBooking();
  }

  loadBooking(): void {
    this.loading = true;
    this.http.get(`${this.API_URL}/bookings/${this.bookingId}`).subscribe({
      next: (response: any) => {
        this.booking = response.data;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = 'Failed to load booking details';
        this.loading = false;
      }
    });
  }

  initiatePayment(): void {
    this.processing = true;
    this.errorMessage = '';

    // Create order on backend
    this.http.post(`${this.API_URL}/payments/create-order`, {
      bookingId: this.bookingId
    }).subscribe({
      next: (response: any) => {
        if (response.success) {
          this.openRazorpay(response.data);
        } else {
          this.errorMessage = response.message || 'Failed to create payment order';
          this.processing = false;
        }
      },
      error: (error) => {
        console.error('Payment initiation error:', error);
        this.errorMessage = error.error?.message || 'Failed to initiate payment';
        this.processing = false;
      }
    });
  }

  openRazorpay(orderData: any): void {
    const options = {
      key: orderData.key, // Get key from backend response
      amount: orderData.amount * 100, // Amount in paise
      currency: orderData.currency,
      name: 'Hotel Management System',
      description: `Booking #${this.booking?.bookingNumber || this.booking?._id || orderData.booking?.bookingId || ''}`,
      order_id: orderData.orderId,
      handler: (response: any) => {
        this.verifyPayment(response, orderData.paymentId);
      },
      prefill: {
        name: `${this.booking?.guestDetails?.firstName || ''} ${this.booking?.guestDetails?.lastName || ''}`.trim() || 
              orderData.booking?.guestDetails?.firstName || '',
        email: this.booking?.guestDetails?.email || orderData.booking?.guestDetails?.email || '',
        contact: this.booking?.guestDetails?.phone || orderData.booking?.guestDetails?.phone || ''
      },
      theme: {
        color: '#4a90e2'
      },
      modal: {
        ondismiss: () => {
          this.processing = false;
          this.errorMessage = 'Payment cancelled';
        }
      }
    };

    const razorpay = new Razorpay(options);
    razorpay.open();
  }

  verifyPayment(paymentResponse: any, paymentId: string): void {
    this.http.post(`${this.API_URL}/payments/verify`, {
      paymentId: paymentId,
      razorpayOrderId: paymentResponse.razorpay_order_id,
      razorpayPaymentId: paymentResponse.razorpay_payment_id,
      razorpaySignature: paymentResponse.razorpay_signature
    }).subscribe({
      next: (response: any) => {
        if (response.success) {
          this.router.navigate(['/bookings/success'], { 
            queryParams: { bookingId: this.bookingId } 
          });
        } else {
          this.errorMessage = response.message || 'Payment verification failed';
          this.processing = false;
        }
      },
      error: (error) => {
        console.error('Payment verification error:', error);
        this.errorMessage = error.error?.message || 'Payment verification failed';
        this.processing = false;
      }
    });
  }

  payLater(): void {
    this.processing = true;
    // Update booking to pay-at-hotel
    this.http.post(`${this.API_URL}/bookings/${this.bookingId}/pay-at-hotel`, {}).subscribe({
      next: (response: any) => {
        if (response.success) {
          this.router.navigate(['/bookings/success'], { 
            queryParams: { bookingId: this.bookingId } 
          });
        } else {
          this.errorMessage = response.message || 'Failed to update booking';
          this.processing = false;
        }
      },
      error: (error) => {
        console.error('Pay later error:', error);
        this.errorMessage = error.error?.message || 'Failed to update booking';
        this.processing = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/bookings']);
  }
}
