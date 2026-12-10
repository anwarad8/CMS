/*
 * TODO(T-01, Bilisuma): TEMPORARY PLACEHOLDER DATA.
 *
 * The real category, campus area and building lists are defined by T-01 and,
 * per the Sprint 1 plan (section 5), are meant to live in one shared file
 * (server/constants.js) that the client copies or fetches. That file does not
 * exist yet. Replace the values below with the T-01 lists, keeping the same
 * shapes, and nothing else in the form needs to change.
 *
 * Placeholder rules used until T-01 answers:
 *  - Categories are the six from SRS FR7 / Annex 1.
 *  - Every building belongs to one campus area (SRS Table 3.11).
 *  - `isDormitory` buildings make Floor and Room required (SRS FR8).
 */

export const CATEGORIES = [
  'Plumbing/Water',
  'Electrical',
  'Furniture',
  'Doors and Locks',
  'Network/Internet',
  'Other',
]

export const CAMPUS_AREAS = ['Main campus', 'Science campus']

export const BUILDINGS = [
  { name: 'Block A', campusArea: 'Main campus', isDormitory: false },
  { name: 'Block B', campusArea: 'Main campus', isDormitory: false },
  { name: 'Library', campusArea: 'Main campus', isDormitory: false },
  { name: 'Dormitory Block 5', campusArea: 'Main campus', isDormitory: true },
  { name: 'Dormitory Block 6', campusArea: 'Main campus', isDormitory: true },
  { name: 'Laboratory Block', campusArea: 'Science campus', isDormitory: false },
  { name: 'Science Block 1', campusArea: 'Science campus', isDormitory: false },
  { name: 'Dormitory Block 7', campusArea: 'Science campus', isDormitory: true },
]

// Floor is text of up to 10 characters in the SRS; a short list matches Figure 3.9.
export const FLOORS = ['Ground', '1', '2', '3', '4', '5', '6']

export const EMPTY_REQUEST_VALUES = {
  title: '',
  description: '',
  category: '',
  campusArea: '',
  building: '',
  floor: '',
  room: '',
}

export const DESCRIPTION_MIN_LENGTH = 1
export const DESCRIPTION_MAX_LENGTH = 1000
export const TITLE_MAX_LENGTH = 100
export const PHOTO_MAX_SIZE_BYTES = 5 * 1024 * 1024

export function findBuilding(name) {
  return BUILDINGS.find((building) => building.name === name)
}

export function getBuildingsForArea(campusArea) {
  return BUILDINGS.filter((building) => building.campusArea === campusArea)
}

export function isDormitoryBuilding(name) {
  return Boolean(findBuilding(name)?.isDormitory)
}
