import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { HomePageComponent } from './home-page.component';
import { AgentsService } from '../../../agents/services/agents.service';
import { ListingsService } from '../../../listings/services/listings.service';

describe('HomePageComponent', () => {
  let component: HomePageComponent;
  let fixture: ComponentFixture<HomePageComponent>;
  let agentsService: jasmine.SpyObj<AgentsService>;

  beforeEach(async () => {
    agentsService = jasmine.createSpyObj<AgentsService>('AgentsService', ['getAgents']);
    agentsService.getAgents.and.returnValue(
      of({ items: [], page: 1, totalPages: 0, total: 0 })
    );
    const listingsService = jasmine.createSpyObj<ListingsService>(
      'ListingsService',
      ['readLastPlace', 'getHotCarousel']
    );
    listingsService.readLastPlace.and.returnValue({
      placeId: 'place-123',
      locationName: 'Toronto'
    });
    listingsService.getHotCarousel.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [HomePageComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: AgentsService, useValue: agentsService },
        { provide: ListingsService, useValue: listingsService }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HomePageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads three agents for the last selected location', () => {
    expect(agentsService.getAgents).toHaveBeenCalledWith({
      page: 1,
      limit: 3,
      location: 'Toronto'
    });
  });

  it('loads three agents when a location is selected', () => {
    component.onAgentLocationSelected('Vancouver');

    expect(agentsService.getAgents).toHaveBeenCalledWith({
      page: 1,
      limit: 3,
      location: 'Vancouver'
    });
  });
});
