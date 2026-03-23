import { Component, OnInit } from '@angular/core';
import { AdminService } from '@core/services/admin.service';
import { BookingService } from '@core/services/booking.service';
import { AnalyticsService } from '@core/services/analytics.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  stats: any = {
    totalBookings: 0,
    totalRevenue: 0,
    occupancyRate: 0,
    totalUsers: 0,
    confirmedBookings: 0,
    completedBookings: 0,
    cancelledBookings: 0,
    totalRooms: 0,
    occupiedRooms: 0,
    avgBookingValue: 0
  };

  analyticsData: any = {
    charts: {
      revenueByMonth: [],
      bookingStatusDistribution: [],
      roomTypePopularity: []
    }
  };

  recentBookings: any[] = [];
  loading = false;
  isLoadingBookings = false;

  // Chart configurations
  revenueChartConfig: any = null;
  bookingStatusChartConfig: any = null;
  roomTypeChartConfig: any = null;

  constructor(
    private adminService: AdminService,
    private bookingService: BookingService,
    private analyticsService: AnalyticsService,
    private router: Router
  ) {}

  ngOnInit(): void {
    console.log('Dashboard component initialized');
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.loading = true;
    console.log('Loading dashboard data...');

    // Load analytics data
    this.analyticsService.getDashboardAnalytics().subscribe(
      (response) => {
        console.log('Analytics data loaded:', response);
        this.stats = response.data?.overview || this.stats;
        this.analyticsData = {
          charts: response.data?.charts || this.analyticsData.charts
        };
        this.generateCharts();
        this.loading = false;
      },
      (error) => {
        console.error('Error loading analytics:', error);
        this.loading = false;
      }
    );

    // Load recent bookings
    this.bookingService.getAllBookings().subscribe(
      (response: any) => {
        this.recentBookings = response.data?.slice(0, 5) || [];
      },
      (error) => {
        console.error('Error loading bookings:', error);
      }
    );
  }

  generateCharts(): void {
    // Revenue Chart
    if (this.analyticsData.charts.revenueByMonth && this.analyticsData.charts.revenueByMonth.length > 0) {
      const revenueMonths = this.analyticsData.charts.revenueByMonth.map((item: any) => 
        `${item._id.year}-${String(item._id.month).padStart(2, '0')}`
      );
      const revenueValues = this.analyticsData.charts.revenueByMonth.map((item: any) => item.revenue);

      this.revenueChartConfig = {
        labels: revenueMonths,
        datasets: [{
          label: 'Monthly Revenue',
          data: revenueValues,
          borderColor: '#007bff',
          backgroundColor: 'rgba(0, 123, 255, 0.1)',
          tension: 0.4,
          fill: true,
          borderWidth: 2,
          pointRadius: 4,
          pointBackgroundColor: '#007bff',
          pointBorderColor: '#fff',
          pointHoverRadius: 6
        }]
      };
    }

    // Booking Status Chart
    if (this.analyticsData.charts.bookingStatusDistribution && this.analyticsData.charts.bookingStatusDistribution.length > 0) {
      const statusLabels = this.analyticsData.charts.bookingStatusDistribution.map((item: any) => 
        item._id?.charAt(0).toUpperCase() + item._id?.slice(1) || 'Unknown'
      );
      const statusValues = this.analyticsData.charts.bookingStatusDistribution.map((item: any) => item.count);

      const colors = ['#28a745', '#007bff', '#ffc107', '#dc3545'];

      this.bookingStatusChartConfig = {
        labels: statusLabels,
        datasets: [{
          label: 'Booking Status',
          data: statusValues,
          backgroundColor: colors.slice(0, statusLabels.length),
          borderColor: '#fff',
          borderWidth: 2
        }]
      };
    }

    // Room Type Chart
    if (this.analyticsData.charts.roomTypePopularity && this.analyticsData.charts.roomTypePopularity.length > 0) {
      const roomLabels = this.analyticsData.charts.roomTypePopularity.map((item: any) => item._id || 'Unknown');
      const roomCounts = this.analyticsData.charts.roomTypePopularity.map((item: any) => item.count);
      const roomRevenues = this.analyticsData.charts.roomTypePopularity.map((item: any) => item.revenue);

      this.roomTypeChartConfig = {
        labels: roomLabels,
        datasets: [
          {
            label: 'Bookings',
            data: roomCounts,
            backgroundColor: '#007bff',
            borderColor: '#0056b3',
            borderWidth: 1
          },
          {
            label: 'Revenue (₹)',
            data: roomRevenues,
            backgroundColor: '#28a745',
            borderColor: '#1e7e34',
            borderWidth: 1,
            yAxisID: 'y1'
          }
        ]
      };
    }
  }

  getBookingStatusBadgeClass(status: string): string {
    switch (status?.toLowerCase()) {
      case 'confirmed':
        return 'badge bg-success';
      case 'pending':
        return 'badge bg-warning';
      case 'checked-in':
        return 'badge bg-info';
      case 'checked-out':
        return 'badge bg-primary';
      case 'cancelled':
        return 'badge bg-danger';
      default:
        return 'badge bg-secondary';
    }
  }

  navigateToBooking(bookingId: string): void {
    this.router.navigate(['/admin/bookings', bookingId]);
  }

  getStatusClass(status: string): string {
    // All statuses use green badge
    return 'badge-success';
  }

  navigateTo(page: string): void {
    this.router.navigate([`/admin/${page}`]);
  }

  formatDate(date: string | Date): string {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  refreshData(): void {
    this.loadDashboardData();
  }
}
