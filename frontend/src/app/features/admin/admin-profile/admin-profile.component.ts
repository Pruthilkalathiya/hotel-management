import { Component, OnInit } from '@angular/core';
import { AuthService } from '@core/services/auth.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-admin-profile',
  templateUrl: './admin-profile.component.html',
  styleUrls: ['./admin-profile.component.css']
})
export class AdminProfileComponent implements OnInit {
  activeTab = 'profile';
  
  profileForm!: FormGroup;
  passwordForm!: FormGroup;
  profile: any = {};
  sessions: any[] = [];
  loginHistory: any[] = [];
  
  isLoading = false;
  isSaving = false;
  isEditMode = false;
  showDeleteConfirm = false;
  successMessage = '';
  errorMessage = '';
  
  constructor(
    private authService: AuthService,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.initializeForms();
    this.loadProfile();
    this.loadSessions();
    this.loadLoginHistory();
  }

  initializeForms(): void {
    this.profileForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      gender: ['', Validators.required],
      address: ['', Validators.required],
      city: ['', Validators.required],
      state: ['', Validators.required],
      zipCode: ['', [Validators.required, Validators.pattern(/^[0-9]{6}$/)]]
    });
    
    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required, Validators.minLength(6)]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    }, { validators: this.passwordMatchValidator });
    
    this.profileForm.disable();
  }

  passwordMatchValidator(form: FormGroup) {
    const newPassword = form.get('newPassword');
    const confirmPassword = form.get('confirmPassword');
    return newPassword && confirmPassword && newPassword.value === confirmPassword.value
      ? null : { passwordMismatch: true };
  }

  loadProfile(): void {
    this.isLoading = true;
    this.authService.getUserProfile().subscribe(
      (response) => {
        this.profile = response.data || {};
        this.updateProfileForm();
        this.isLoading = false;
      },
      (error) => {
        this.showError('Error loading profile');
        this.isLoading = false;
      }
    );
  }

  updateProfileForm(): void {
    if (this.profile) {
      // Enable the form temporarily to update values
      this.profileForm.enable();
      this.profileForm.patchValue({
        name: this.profile.name || '',
        email: this.profile.email || '',
        phone: this.profile.phone || '',
        gender: this.profile.gender || '',
        address: this.profile.address || '',
        city: this.profile.city || '',
        state: this.profile.state || '',
        zipCode: this.profile.zipCode || ''
      });
      // Disable the form again if not in edit mode
      if (!this.isEditMode) {
        this.profileForm.disable();
      }
    }
  }

  enableEditMode(): void {
    this.isEditMode = true;
    this.profileForm.enable();
    // Mark all fields as untouched to clear validation messages
    Object.keys(this.profileForm.controls).forEach(key => {
      this.profileForm.get(key)?.markAsUntouched();
    });
  }

  cancelEdit(): void {
    this.isEditMode = false;
    this.profileForm.disable();
    this.updateProfileForm();
    this.errorMessage = '';
    // Mark all fields as untouched to clear validation messages
    Object.keys(this.profileForm.controls).forEach(key => {
      this.profileForm.get(key)?.markAsUntouched();
    });
  }

  updateProfile(): void {
    if (this.profileForm.invalid) {
      Object.keys(this.profileForm.controls).forEach(key => {
        this.profileForm.get(key)?.markAsTouched();
      });
      this.showError('Please fill all required fields correctly');
      return;
    }

    this.isSaving = true;
    const profileData = this.profileForm.getRawValue();

    this.authService.updateUserProfile(profileData).subscribe(
      (response) => {
        this.profile = response.data || profileData;
        this.updateProfileForm();
        this.showSuccess('Profile updated successfully');
        this.isEditMode = false;
        this.profileForm.disable();
        this.isSaving = false;
      },
      (error) => {
        const errorMsg = error.error?.message || 'Error updating profile. Please try again.';
        this.showError(errorMsg);
        this.isSaving = false;
      }
    );
  }

  deleteProfile(): void {
    if (!confirm('Are you sure you want to delete your profile? This action cannot be undone.')) {
      return;
    }

    this.isSaving = true;
    this.authService.deleteUserProfile().subscribe(
      () => {
        this.showSuccess('Profile deleted successfully. Redirecting...');
        setTimeout(() => {
          this.authService.logout();
        }, 2000);
        this.isSaving = false;
      },
      (error) => {
        const errorMsg = error.error?.message || 'Error deleting profile. Please try again.';
        this.showError(errorMsg);
        this.isSaving = false;
      }
    );
  }

  loadSessions(): void {
    // Load active sessions
    this.sessions = [
      { id: 1, device: 'Chrome on Windows', location: 'Mumbai, India', lastActive: new Date(), current: true },
      { id: 2, device: 'Firefox on Mac', location: 'Delhi, India', lastActive: new Date(Date.now() - 86400000), current: false }
    ];
  }

  loadLoginHistory(): void {
    // Load login history
    this.loginHistory = [
      { date: new Date(), device: 'Chrome on Windows', location: 'Mumbai, India', ip: '192.168.1.1', status: 'success' },
      { date: new Date(Date.now() - 86400000), device: 'Firefox on Mac', location: 'Delhi, India', ip: '192.168.1.2', status: 'success' }
    ];
  }

  switchTab(tab: string): void {
    this.activeTab = tab;
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      Object.keys(this.passwordForm.controls).forEach(key => {
        this.passwordForm.get(key)?.markAsTouched();
      });
      return;
    }
    
    this.isSaving = true;
    const { currentPassword, newPassword } = this.passwordForm.value;
    
    this.authService.changePassword({ currentPassword, newPassword }).subscribe(
      () => {
        this.showSuccess('Password changed successfully');
        this.passwordForm.reset();
        this.isSaving = false;
      },
      (error) => {
        this.showError('Error changing password. Please check your current password.');
        this.isSaving = false;
      }
    );
  }

  logoutSession(sessionId: number): void {
    if (!confirm('Logout this session?')) return;
    
    this.sessions = this.sessions.filter(s => s.id !== sessionId);
    this.showSuccess('Session logged out successfully');
  }

  logoutAllSessions(): void {
    if (!confirm('Logout all other sessions?')) return;
    
    this.sessions = this.sessions.filter(s => s.current);
    this.showSuccess('All other sessions logged out');
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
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
