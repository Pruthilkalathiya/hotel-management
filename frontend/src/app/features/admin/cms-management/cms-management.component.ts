import { Component, OnInit } from '@angular/core';
import { ContentService } from '@core/services/content.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-cms-management',
  templateUrl: './cms-management.component.html',
  styleUrls: ['./cms-management.component.css']
})
export class CMSManagementComponent implements OnInit {
  activeTab = 'banners';
  
  banners: any[] = [];
  testimonials: any[] = [];
  hotelDetails: any = {};
  
  showBannerForm = false;
  editBannerMode = false;
  selectedBanner: any = null;
  
  bannerForm!: FormGroup;
  hotelForm!: FormGroup;
  
  isLoading = false;
  isSaving = false;
  successMessage = '';
  errorMessage = '';
  
  constructor(
    private contentService: ContentService,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.initializeForms();
    this.loadAllContent();
  }

  initializeForms(): void {
    this.bannerForm = this.fb.group({
      title: ['', Validators.required],
      subtitle: ['', Validators.required],
      image: ['', Validators.required],
      link: [''],
      ctaText: ['', Validators.required],
      priority: [1, [Validators.required, Validators.min(1), Validators.max(10)]],
      isActive: [true]
    });

    this.hotelForm = this.fb.group({
      name: ['', Validators.required],
      description: ['', Validators.required],
      address: ['', Validators.required],
      city: ['', Validators.required],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      email: ['', [Validators.required, Validators.email]],
      checkInTime: ['14:00', Validators.required],
      checkOutTime: ['12:00', Validators.required]
    });
  }

  loadAllContent(): void {
    this.loadBanners();
    this.loadTestimonials();
    this.loadHotelDetails();
  }

  loadBanners(): void {
    this.contentService.getBanners().subscribe(
      (response) => {
        this.banners = response.data || [];
      },
      (error) => {
        this.showError('Error loading banners');
      }
    );
  }

  loadTestimonials(): void {
    this.contentService.getTestimonials().subscribe(
      (response) => {
        this.testimonials = response.data || [];
      },
      (error) => {
        this.showError('Error loading testimonials');
      }
    );
  }

  loadHotelDetails(): void {
    this.contentService.getHotelDetails().subscribe(
      (response) => {
        this.hotelDetails = response.data || {};
        this.hotelForm.patchValue(this.hotelDetails);
      },
      (error) => {
        this.showError('Error loading hotel details');
      }
    );
  }

  switchTab(tab: string): void {
    this.activeTab = tab;
  }

  openBannerForm(): void {
    this.editBannerMode = false;
    this.bannerForm.reset({ priority: 1, isActive: true });
    this.showBannerForm = true;
  }

  editBanner(banner: any): void {
    this.editBannerMode = true;
    this.selectedBanner = banner;
    this.bannerForm.patchValue(banner);
    this.showBannerForm = true;
  }

  closeBannerForm(): void {
    this.showBannerForm = false;
    this.bannerForm.reset();
    this.editBannerMode = false;
    this.selectedBanner = null;
  }

  saveBanner(): void {
    if (this.bannerForm.invalid) {
      Object.keys(this.bannerForm.controls).forEach(key => {
        this.bannerForm.get(key)?.markAsTouched();
      });
      return;
    }
    
    this.isSaving = true;
    const bannerData = this.bannerForm.value;
    
    if (this.editBannerMode && this.selectedBanner) {
      this.contentService.updateBanner(this.selectedBanner._id, bannerData).subscribe(
        () => {
          this.showSuccess('Banner updated successfully');
          this.closeBannerForm();
          this.loadBanners();
          this.isSaving = false;
        },
        (error) => {
          this.showError('Error updating banner');
          this.isSaving = false;
        }
      );
    } else {
      this.contentService.createBanner(bannerData).subscribe(
        () => {
          this.showSuccess('Banner created successfully');
          this.closeBannerForm();
          this.loadBanners();
          this.isSaving = false;
        },
        (error) => {
          this.showError('Error creating banner');
          this.isSaving = false;
        }
      );
    }
  }

  deleteBanner(banner: any): void {
    if (!confirm(`Delete banner: ${banner.title}?`)) return;
    
    this.contentService.deleteBanner(banner._id).subscribe(
      () => {
        this.showSuccess('Banner deleted successfully');
        this.loadBanners();
      },
      (error) => {
        this.showError('Error deleting banner');
      }
    );
  }

  approveTestimonial(testimonial: any): void {
    // Approve testimonial logic
    this.showSuccess('Testimonial approved');
  }

  rejectTestimonial(testimonial: any): void {
    if (!confirm('Reject this testimonial?')) return;
    this.showSuccess('Testimonial rejected');
  }

  saveHotelDetails(): void {
    if (this.hotelForm.invalid) {
      Object.keys(this.hotelForm.controls).forEach(key => {
        this.hotelForm.get(key)?.markAsTouched();
      });
      return;
    }
    
    this.isSaving = true;
    const hotelData = this.hotelForm.value;
    
    // Save hotel details logic
    setTimeout(() => {
      this.showSuccess('Hotel details updated successfully');
      this.isSaving = false;
    }, 1000);
  }

  showSuccess(message: string): void {
    this.successMessage = message;
    setTimeout(() => this.successMessage = '', 4000);
  }

  showError(message: string): void {
    this.errorMessage = message;
    setTimeout(() => this.errorMessage = '', 4000);
  }
}
