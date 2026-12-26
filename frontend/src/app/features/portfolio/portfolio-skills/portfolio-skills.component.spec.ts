import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { PortfolioSkillsComponent } from './portfolio-skills.component';
import { PortfolioDataService } from '../services/portfolio-data.service';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';

class MockPortfolioDataService {
  loading = signal(false);
  profile = signal<any>(null);
  avatarUrl = signal<string | null>(null);
  bannerUrl = signal<string | null>(null);
  projects = signal<any[]>([]);
  experiences = signal<any[]>([]);
  educations = signal<any[]>([]);
  competitions = signal<any[]>([]);
  events = signal<any[]>([]);
  skillCategories = signal<any[]>([]);
  cvDocuments = signal<any[]>([]);
  initialize = vi.fn().mockResolvedValue(undefined);
  getEntityTranslation = vi.fn().mockReturnValue('');
  getSkillUsages = vi.fn().mockReturnValue([]);
  getAllSkillNames = vi.fn().mockReturnValue([]);
  getGroupedSkillNamesBySourceType = vi.fn().mockReturnValue([]);
  getSkillName = vi.fn().mockReturnValue('');
  getSubProjects = vi.fn().mockReturnValue([]);
  getCategoryName = vi.fn().mockReturnValue('');
  getSkillDescription = vi.fn().mockReturnValue('');
}

class MockSeoService {
  updateMeta = vi.fn();
  setJsonLd = vi.fn();
  getSiteUrl = vi.fn().mockReturnValue('https://test.com');
  buildBreadcrumbSchema = vi.fn().mockReturnValue({});
}

class MockTranslateService {
  currentLang = vi.fn().mockReturnValue('es');
  instant = vi.fn().mockReturnValue('');
  version = vi.fn().mockReturnValue(0);
}

describe('PortfolioSkillsComponent', () => {
  let mockDataService: MockPortfolioDataService;

  beforeEach(async () => {
    mockDataService = new MockPortfolioDataService();

    await TestBed.configureTestingModule({
      imports: [PortfolioSkillsComponent],
      providers: [
        provideRouter([]),
        { provide: PortfolioDataService, useValue: mockDataService },
        { provide: SeoService, useClass: MockSeoService },
        { provide: TranslateService, useClass: MockTranslateService },
      ],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(PortfolioSkillsComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  const python = { id: 10, skill_category_id: 1, calculatedLevel: 5, name: 'Python' };
  const react = { id: 11, skill_category_id: 2, calculatedLevel: 3, name: 'React' };
  const spanish = { id: 12, skill_category_id: 3, calculatedLevel: 0, name: 'Spanish' };

  function createWithSkills() {
    mockDataService.getEntityTranslation.mockImplementation((entity: any) => entity.name);
    mockDataService.skillCategories.set([
      { id: 1, code: 'backend', skills: [python] },
      { id: 2, code: 'frontend', skills: [react] },
      { id: 3, code: 'languages', skills: [spanish] },
    ]);
    mockDataService.projects.set([{ id: 1, name: 'mesaYA - Restaurant platform' }]);
    mockDataService.experiences.set([{ id: 4, company: 'Patrimore', end_date: null }]);
    mockDataService.getSkillUsages.mockReturnValue([{ skill_id: 10 }]);
    return TestBed.createComponent(PortfolioSkillsComponent).componentInstance;
  }

  it('groups technical skills by strength and leaves out empty groups', () => {
    const component = createWithSkills();
    expect(component.strengthGroups().map((group) => group.strength)).toEqual([
      'strong',
      'working',
    ]);
  });

  it('keeps spoken languages apart from technical skills', () => {
    const component = createWithSkills();
    expect(component.languages().map((skill) => skill.id)).toEqual([12]);
    expect(component.filteredSkills().map(({ skill }) => skill.id)).toEqual([10, 11]);
  });

  it('links a skill to the companies and projects that used it', () => {
    const component = createWithSkills();
    const uses = component.uses(component.filteredSkills()[0]);
    expect(uses.map((use) => use.label)).toEqual(['Patrimore', 'mesaYA']);
    expect(uses[0].link.slice(-2)).toEqual(['experience', 4]);
  });

  it('filters by name and by category', () => {
    const component = createWithSkills();
    component.onSearchChange('  REACT ');
    expect(component.filteredSkills().map(({ skill }) => skill.id)).toEqual([11]);

    component.onSearchChange('');
    component.onCategoryFilterChange('1');
    expect(component.filteredSkills().map(({ skill }) => skill.id)).toEqual([10]);
  });
});
