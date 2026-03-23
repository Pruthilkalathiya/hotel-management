import { Component, OnInit } from '@angular/core';
import { BookingService } from '@core/services/booking.service';
import { RoomService } from '@core/services/room.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-bookings-management',
  templateUrl: './bookings-management.component.html',
  styleUrls: ['./bookings-management.component.css']
})
export class BookingsManagementComponent implements OnInit {
  // Data Properties
  bookings: any[] = [];
  filteredBookings: any[] = [];
  rooms: any[] = [];
  
  // Form Properties
  statusForm!: FormGroup;
  roomAssignForm!: FormGroup;
  
  // Modal Properties
  showDetailsModal = false;
  showStatusModal = false;
  showRoomAssignModal = false;
  showRefundModal = false;
  selectedBooking: any = null;
  
  // Filter Properties
  searchTerm = '';
  selectedStatus = '';
  selectedPaymentStatus = '';
  dateRangeStart = '';
  dateRangeEnd = '';
  
  // UI Properties
  isLoading = false;
  isSaving = false;
  successMessage = '';
  errorMessage = '';
  
  // Status Options
  bookingStatuses = ['pending', 'confirmed', 'checked-in', 'checked-out', 'cancelled'];
  paymentStatuses = ['pending', 'completed', 'failed', 'refunded'];

  constructor(
    private bookingService: BookingService,
    private roomService: RoomService,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.initializeForms();
    this.loadBookings();
    this.loadRooms();
  }

  // Form Initialization
  initializeForms(): void {
    this.statusForm = this.fb.group({
      status: ['', Validators.required],
      notes: ['']
    });

    this.roomAssignForm = this.fb.group({
      roomId: ['', Validators.required]
    });
  }

  // Data Loading
  loadBookings(): void {
    this.isLoading = true;
    this.bookingService.getAllBookings().subscribe(
      (response) => {
        this.bookings = (response.data || []).sort((a: any, b: any) => {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
        this.filterBookings();
        this.isLoading = false;
      },
      (error) => {
        this.showError('Error loading bookings');
        this.isLoading = false;
      }
    );
  }

  loadRooms(): void {
    this.roomService.getRooms().subscribe(
      (response) => {
        this.rooms = response.data || [];
      },
      (error) => {
        console.error('Error loading rooms:', error);
      }
    );
  }

  // Filtering
  filterBookings(): void {
    this.filteredBookings = this.bookings.filter(booking => {
      const matchesSearch = 
        booking.bookingNumber.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        booking.guestName.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        booking.guestEmail.toLowerCase().includes(this.searchTerm.toLowerCase());
      
      const matchesStatus = !this.selectedStatus || booking.status === this.selectedStatus;
      const matchesPayment = !this.selectedPaymentStatus || booking.paymentStatus === this.selectedPaymentStatus;
      
      let matchesDate = true;
      if (this.dateRangeStart || this.dateRangeEnd) {
        const checkIn = new Date(booking.checkInDate);
        if (this.dateRangeStart && checkIn < new Date(this.dateRangeStart)) matchesDate = false;
        if (this.dateRangeEnd && checkIn > new Date(this.dateRangeEnd)) matchesDate = false;
      }

      return matchesSearch && matchesStatus && matchesPayment && matchesDate;
    });
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedStatus = '';
    this.selectedPaymentStatus = '';
    this.dateRangeStart = '';
    this.dateRangeEnd = '';
    this.filterBookings();
  }

  // Statistics
  getTotalRevenue(): number {
    return this.filteredBookings.reduce((sum, b) => {
      if (b.paymentStatus === 'completed') {
        return sum + (b.totalAmount || 0);
      }
      return sum;
    }, 0);
  }

  getPendingBookings(): number {
    return this.filteredBookings.filter(b => b.status === 'pending').length;
  }

  getConfirmedBookings(): number {
    return this.filteredBookings.filter(b => b.status === 'confirmed').length;
  }

  getCheckedInCount(): number {
    return this.filteredBookings.filter(b => b.status === 'checked-in').length;
  }

  // Booking Actions
  viewDetails(booking: any): void {
    this.selectedBooking = booking;
    this.showDetailsModal = true;
  }

  closeDetailsModal(): void {
    this.showDetailsModal = false;
    this.selectedBooking = null;
  }

  openStatusModal(booking: any): void {
    this.selectedBooking = booking;
    this.statusForm.patchValue({ status: booking.status });
    this.showStatusModal = true;
  }

  closeStatusModal(): void {
    this.showStatusModal = false;
    this.statusForm.reset();
  }

  updateStatus(): void {
    if (this.statusForm.invalid || !this.selectedBooking) {
      this.showError('Please select a status');
      return;
    }

    this.isSaving = true;
    const data = this.statusForm.value;

    this.bookingService.updateBookingStatus(this.selectedBooking._id, data).subscribe(
      () => {
        this.showSuccess('Booking status updated successfully');
        this.closeStatusModal();
        this.loadBookings();
        this.isSaving = false;
      },
      (error: any) => {
        this.showError('Error updating booking status');
        this.isSaving = false;
      }
    );
  }

  openRoomAssignModal(booking: any): void {
    this.selectedBooking = booking;
    this.roomAssignForm.reset();
    this.showRoomAssignModal = true;
  }

  closeRoomAssignModal(): void {
    this.showRoomAssignModal = false;
    this.roomAssignForm.reset();
  }

  assignRoom(): void {
    if (this.roomAssignForm.invalid || !this.selectedBooking) {
      this.showError('Please select a room');
      return;
    }

    this.isSaving = true;
    const data = {
      roomId: this.roomAssignForm.get('roomId')?.value,
      status: 'confirmed'
    };

    this.bookingService.updateBookingStatus(this.selectedBooking._id, data).subscribe(
      () => {
        this.showSuccess('Room assigned successfully');
        this.closeRoomAssignModal();
        this.loadBookings();
        this.isSaving = false;
      },
      (error: any) => {
        this.showError('Error assigning room');
        this.isSaving = false;
      }
    );
  }

  openRefundModal(booking: any): void {
    if (booking.paymentStatus !== 'completed') {
      this.showError('Only completed payments can be refunded');
      return;
    }
    this.selectedBooking = booking;
    this.showRefundModal = true;
  }

  closeRefundModal(): void {
    this.showRefundModal = false;
    this.selectedBooking = null;
  }

  processRefund(): void {
    if (!this.selectedBooking) return;

    this.isSaving = true;
    // Refund endpoint might be different - adjust based on your backend
    this.bookingService.updateBookingStatus(this.selectedBooking._id, { paymentStatus: 'refunded' }).subscribe(
      () => {
        this.showSuccess('Refund processed successfully');
        this.closeRefundModal();
        this.loadBookings();
        this.isSaving = false;
      },
      (error: any) => {
        this.showError('Error processing refund');
        this.isSaving = false;
      }
    );
  }

  downloadInvoice(booking: any): void {
    // Generate and download invoice - integrate with PDF library
    this.showSuccess('Invoice download initiated');
  }

  // Helper Methods
  getStatusBadgeClass(status: string): string {
    // All status badges are green
    return 'badge-success';
  }

  getPaymentStatusBadgeClass(status: string): string {
    // All payment badges are green
    return 'badge-success';
  }

  getRoomName(roomId: string): string {
    const room = this.rooms.find(r => r._id === roomId);
    return room ? `Room ${room.roomNumber} (${room.roomType})` : 'Not Assigned';
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: '2-digit'
    });
  }

  calculateNights(checkIn: string, checkOut: string): number {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  }

  // Notification Methods
  showSuccess(message: string): void {
    this.successMessage = message;
    setTimeout(() => {
      this.successMessage = '';
    }, 4000);
  }

  showError(message: string): void {
    this.errorMessage = message;
    setTimeout(() => {
      this.errorMessage = '';
    }, 4000);
  }
}
