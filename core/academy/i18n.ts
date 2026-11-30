import type { AcademyDirection } from '@/core/academy/types';

export interface AcademyLocaleBundle {
  locale: string;
  dir: AcademyDirection;
  labels: {
    academyTitle: string;
    academySubtitle: string;
    safetyNotice: string;
    emptyStateTitle: string;
    emptyStateDescription: string;
    tabs: {
      overview: string;
      paths: string;
      missions: string;
      scenarios: string;
      assessments: string;
      library: string;
      progress: string;
    };
  };
}

export const ACADEMY_DEFAULT_LOCALE: AcademyLocaleBundle = {
  locale: 'en',
  dir: 'ltr',
  labels: {
    academyTitle: 'FLIPPER LAB Academy',
    academySubtitle:
      'Structured hardware engineering paths, hands-on simulator missions, multi-step diagnostic scenarios, and an engineering knowledge library connected directly to live virtual instruments.',
    safetyNotice:
      'All lessons, signal captures, electronics laboratories, and OS/network experiments run inside isolated browser simulation engines with zero physical hardware interaction.',
    emptyStateTitle: 'Curriculum Not Started',
    emptyStateDescription:
      'Begin with Path A Lesson 1 to inspect microcontroller buses and voltage domains, or launch an interactive mission directly inside the live simulator.',
    tabs: {
      overview: 'Overview',
      paths: 'Learning Paths',
      missions: 'Missions (24)',
      scenarios: 'Scenarios',
      assessments: 'Assessments',
      library: 'Knowledge Library',
      progress: 'Progress & Achievements',
    },
  },
};
