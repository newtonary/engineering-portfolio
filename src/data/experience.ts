export const roles = [
  {
    title: 'Electrical & Network Systems Technician',
    organization: 'AMJ Community Canada',
    period: 'May to August 2026',
    planned: false,
    summary:
      'Assigned to determine whether a grid-connected solar PV system was technically and economically feasible on an existing property.',
    points: [
      'Reconciled interval-metered electricity data into a 532 MWh annual demand baseline.',
      'Sized a 125 kW DC system against a 135 kW DC site limit and built the 25-year cost model behind it.',
      'Screened seven regulatory and engineering areas and listed the verification each one still required.',
    ],
    work: 'solar-pv-feasibility',
  },
  {
    title: 'Formula Electric',
    organization: 'McMaster University',
    period: '2026 to present',
    planned: false,
    summary: 'Powertrain member, research and development. The analysis is still in progress.',
    points: [
      'Refined a MATLAB lap simulation with thermal modelling through repeated iterations with teammates.',
      'Found in simulation that cooling falls short above 55 °C, with rapid overheating at speed by the third lap.',
      'Identified endurance run time as a second heat source in the simulation.',
      'Ranked the Ampace JP50 above five rival battery cells: the Molicel P50B and P45B, Samsung 50S, EVE 50PL and Ampace JP40.',
      'Comparing 420 V and 600 V systems for a future car.',
    ],
    work: 'formula-electric',
  },
];

export const education = {
  degree: 'B.Eng. Mechanical Engineering (Co-op), 2025 to 2030',
  school: 'McMaster University, Hamilton, Ontario',
};

// A competency is listed only if a project on this site shows it.
export const competencies: { area: string; detail: string; work: string[] }[] = [
  { area: 'Concept selection', detail: 'Requirements, weighted decision matrices, sensitivity of the ranking to its weights', work: ['bottle-opener-wrench', 'tracercam'] },
  { area: 'CAD and drawings', detail: 'Autodesk Inventor, sections and details, datums, position and profile tolerances to ASME Y14.5', work: ['bottle-opener-wrench', 'tracercam'] },
  { area: 'Stress and strength', detail: 'Bending, shear and bearing checks, stress concentration, safety factor by Monte Carlo', work: ['bottle-opener-wrench'] },
  { area: 'Test and measurement', detail: 'Torque and force testing, motor characterization, uncertainty budgets to the GUM, outlier tests', work: ['bottle-opener-wrench', 'tracercam'] },
  { area: 'Failure analysis', detail: 'Problem, cause, fix and result logs; error budgets; probable cause statements', work: ['colgan-3407', 'tracercam'] },
  { area: 'Systems safety', detail: 'Swiss cheese model, minimal cut sets, STPA, FRAM, bow-tie; evidence audit of an accident report', work: ['colgan-3407'] },
  { area: 'Design for manufacture', detail: 'FDM orientation, bridging, tolerance capability, part count', work: ['bottle-opener-wrench', 'tracercam'] },
  { area: 'Cost and capital', detail: 'DFMA costing, CAPEX and OPEX, payback, NPV, break-even volume', work: ['bottle-opener-wrench', 'solar-pv-feasibility'] },
  { area: 'Energy systems', detail: 'Load analysis, PV yield and losses, interconnection and code screening', work: ['solar-pv-feasibility'] },
  { area: 'Applied mathematics', detail: 'Vector calculus, differential forms, balance laws in continuum mechanics and heat transfer', work: ['slope-to-stokes'] },
];
