import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { RoomService } from '@core/services/room.service';
import { Subject, Subscription, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, catchError } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  title = 'Hotel Management System';
  isAuthenticated = false;
  isAdmin = false;
  currentUser: any = null;
  // Search state
  searchQuery = '';
  searchResults: any[] = [];
  showSearch = false;

  private searchSubject = new Subject<string>();
  private searchSub: Subscription | null = null;

  constructor(
    private authService: AuthService,
    public router: Router,
    private roomService: RoomService
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.isAdmin = user?.role === 'admin';
    });
    
    this.authService.token$.subscribe(token => {
      this.isAuthenticated = !!token;
    });

    this.searchSub = this.searchSubject.pipe(
      debounceTime(280),
      distinctUntilChanged(),
      switchMap(q => {
        const term = (q || '').trim();
        if (!term) return of([]);
        return this.roomService.getRooms({ q: term, limit: 6 }).pipe(catchError(() => of([])));
      })
    ).subscribe(results => {
      // roomService may return array or object with data
      if (Array.isArray(results)) this.searchResults = results;
      else this.searchResults = results?.data || results?.rooms || [];
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/rooms']);
  }

  onSearchInput(): void {
    this.searchSubject.next(this.searchQuery || '');
  }

  onSearchFocus(): void {
    this.showSearch = true;
    if (this.searchQuery) this.searchSubject.next(this.searchQuery);
  }

  onSearchBlur(): void {
    setTimeout(() => this.showSearch = false, 180);
  }

  selectSuggestion(item: any): void {
    if (!item) return;
    if (item._id) {
      this.router.navigate(['/rooms', item._id]);
    } else if (item.id) {
      this.router.navigate(['/rooms', item.id]);
    } else {
      this.router.navigate(['/rooms'], { queryParams: { q: this.searchQuery } });
    }
    this.showSearch = false;
    this.searchQuery = '';
    this.searchResults = [];
  }

  ngOnDestroy(): void {
    this.searchSub?.unsubscribe();
  }
}
