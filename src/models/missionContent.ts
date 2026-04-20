export interface MissionBriefSection {
  title: string
  points: string[]
}

export const missionBriefSections: MissionBriefSection[] = [
  {
    title: 'Rationale: Why Lunar South Pole',
    points: [
      'Permanent-shadow regions are likely to trap water ice and volatile compounds.',
      'Polar regolith and thermal gradients preserve clues to early Solar System history.',
      'Future human exploration can use polar resources for oxygen, water, and propellant.',
    ],
  },
  {
    title: 'Engineering Objectives',
    points: [
      'Demonstrate safe, soft landing with robust descent guidance and hazard handling.',
      'Demonstrate rover mobility and local navigation after deployment.',
      'Run in-situ science experiments to characterize lunar surface and near-surface environment.',
    ],
  },
  {
    title: 'Execution Highlights',
    points: [
      'Launch on LVM3, Earth-bound orbit raising, and trans-lunar injection.',
      'Lunar orbit insertion and lander separation before powered descent.',
      'South-pole soft landing followed by rover operations and payload observations.',
    ],
  },
]

export interface MissionTimelineEntry {
  label: string
  dateUtc: string
  note: string
}

export const missionTimeline: MissionTimelineEntry[] = [
  { label: 'Launch', dateUtc: '2023-07-14', note: 'LVM3 M4 launch from SDSC-SHAR.' },
  { label: 'Earth Orbit Raising', dateUtc: '2023-07-15 to 2023-07-25', note: 'Progressive apogee-raising maneuvers.' },
  { label: 'Trans-Lunar Injection', dateUtc: '2023-07-31', note: 'Injection onto lunar transfer trajectory.' },
  { label: 'Lunar Orbit Insertion', dateUtc: '2023-08-05', note: 'Capture into lunar orbit.' },
  { label: 'Lander Separation', dateUtc: '2023-08-17', note: 'Vikram separates for descent operations.' },
  { label: 'Soft Landing', dateUtc: '2023-08-23', note: 'Touchdown near south polar region.' },
  { label: 'Rover Deployment', dateUtc: '2023-08-23', note: 'Pragyan ramp-down and mobility operations.' },
  { label: 'Hop Test', dateUtc: '2023-09-03', note: 'Vikram short hop demonstrates additional capability.' },
]

export interface PayloadCard {
  code: string
  platform: 'Lander' | 'Rover' | 'Propulsion Module'
  whatItDoes: string
}

export const payloadCards: PayloadCard[] = [
  { code: 'ChaSTE', platform: 'Lander', whatItDoes: 'Measures thermal profile and conductivity of lunar top soil.' },
  { code: 'ILSA', platform: 'Lander', whatItDoes: 'Measures local seismic and vibration signatures near landing site.' },
  { code: 'RAMBHA-LP', platform: 'Lander', whatItDoes: 'Measures near-surface plasma density over lunar daytime.' },
  { code: 'LRA', platform: 'Lander', whatItDoes: 'Laser retroreflector array for long-term location referencing.' },
  { code: 'APXS', platform: 'Rover', whatItDoes: 'Derives elemental and chemical composition of nearby rocks/soil.' },
  { code: 'LIBS', platform: 'Rover', whatItDoes: 'Laser-induced breakdown spectroscopy for elemental detection.' },
  { code: 'SHAPE', platform: 'Propulsion Module', whatItDoes: 'Spectro-polarimetric Earth observations from space.' },
]

export const missionResults = [
  'In-situ sulfur detection near south pole by rover spectroscopy payloads.',
  'Surface and sub-surface thermal behavior mapped with strong local variability.',
  'Near-surface plasma values captured at polar location with RAMBHA-LP.',
  'Seismic/vibration signatures recorded including rover movement signatures.',
]
