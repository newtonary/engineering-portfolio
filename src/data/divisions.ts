// The six divisions. Edit names and descriptions here; every page picks them up.
export const divisionIds = [
  'engineering-design',
  'systems-safety',
  'applied-mechanics',
  'electromechanical-systems',
  'experience',
  'publications',
] as const;
export type DivisionId = (typeof divisionIds)[number];

export const divisions: { id: DivisionId; number: string; name: string; short: string; scope: string }[] = [
  {
    id: 'engineering-design',
    number: '01',
    name: 'Engineering Design & Development',
    short: 'Design',
    scope: 'Parts and machines taken from concept selection through drawings, prototype, test and cost.',
  },
  {
    id: 'systems-safety',
    number: '02',
    name: 'Systems Safety & Failure Analysis',
    short: 'Safety',
    scope: 'What failed, what caused it, and what has to change before it runs again.',
  },
  {
    id: 'applied-mechanics',
    number: '03',
    name: 'Applied Mechanics & Computational Engineering',
    short: 'Mechanics',
    scope: 'The mathematics behind stress, heat and flow, worked back to the engineering use.',
  },
  {
    id: 'electromechanical-systems',
    number: '04',
    name: 'Electromechanical Systems & Integration',
    short: 'Electromechanical',
    scope: 'Energy, power and structure sized together against site, code and capital limits.',
  },
  {
    id: 'experience',
    number: '05',
    name: 'Engineering Experience & Capabilities',
    short: 'Experience',
    scope: 'Roles held, and each competency tied to the work that shows it.',
  },
  {
    id: 'publications',
    number: '06',
    name: 'Technical Publications & Research',
    short: 'Publications',
    scope: 'Every report, drawing and paper on this site, in full, as PDF.',
  },
];
export const division = (id: string) => divisions.find((d) => d.id === id)!;
