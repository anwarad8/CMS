export const CATEGORIES = [
  'Plumbing & Water',
  'Electrical & Lighting',
  'Furniture & Fixtures',
  'Doors, Windows & Locks',
  'Network & IT Infrastructure',
  'HVAC & Ventilation',
  'Sanitation & Civil Works',
  'Other',
];

export const CAMPUS_AREAS = [
  '4 Kilo (CNCS)',
  '6 Kilo (Main Campus)',
  '5 Kilo (AAiT)',
  'FBE Campus',
];

export const BUILDING_METADATA = [
  { campusArea: '4 Kilo (CNCS)', name: 'New Building (Graduate & CS)', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: 'Science Library (Digital Library)', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: 'Academic Block A (Classrooms)', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: 'Academic Block B (Classrooms)', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: 'Computer Science Lab Building', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: 'Natural Science Lab Building', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: '4 Kilo Administration Building', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: '4 Kilo Student Cafeteria', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: '4 Kilo Male Dormitory - Block A', isDormitory: true },
  { campusArea: '4 Kilo (CNCS)', name: '4 Kilo Male Dormitory - Block B', isDormitory: true },
  { campusArea: '4 Kilo (CNCS)', name: '4 Kilo Female Dormitory', isDormitory: true },
  { campusArea: '6 Kilo (Main Campus)', name: 'Main Administration Building', isDormitory: false },
  { campusArea: '6 Kilo (Main Campus)', name: 'Kennedy Library', isDormitory: false },
  { campusArea: '6 Kilo (Main Campus)', name: 'Nelson Mandela Hall', isDormitory: false },
  { campusArea: '6 Kilo (Main Campus)', name: 'NCR Classroom Building', isDormitory: false },
  { campusArea: '6 Kilo (Main Campus)', name: '6 Kilo Student Cafeteria', isDormitory: false },
  { campusArea: '6 Kilo (Main Campus)', name: '6 Kilo Male Dormitory', isDormitory: true },
  { campusArea: '6 Kilo (Main Campus)', name: '6 Kilo Female Dormitory', isDormitory: true },
  { campusArea: '5 Kilo (AAiT)', name: 'AAiT Main Academic Block', isDormitory: false },
  { campusArea: '5 Kilo (AAiT)', name: 'AAiT Engineering Labs & Workshops', isDormitory: false },
  { campusArea: '5 Kilo (AAiT)', name: 'AAiT Library', isDormitory: false },
  { campusArea: '5 Kilo (AAiT)', name: '5 Kilo Student Dormitory', isDormitory: true },
  { campusArea: 'FBE Campus', name: 'FBE Academic Building', isDormitory: false },
  { campusArea: 'FBE Campus', name: 'FBE Library', isDormitory: false },
  { campusArea: 'FBE Campus', name: 'FBE Student Dormitory', isDormitory: true },
];

export const BUILDING_NAMES = BUILDING_METADATA.map(({ name }) => name);
export const BUILDINGS = BUILDING_NAMES;

export const REQUEST_STATUSES = [
  'Submitted',
  'Assigned',
  'In Progress',
  'Completed',
  'Rejected',
  'Cancelled',
];

export const PHOTO_FIELD_NAME = 'photo';
export const PHOTO_MAX_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PHOTO_MIME_TYPES = ['image/jpeg', 'image/png'];
export const ALLOWED_PHOTO_EXTENSIONS = ['.jpg', '.jpeg', '.png'];
export const TITLE_MAX_LENGTH = 100;
export const FLOOR_MAX_LENGTH = 10;
export const ROOM_MAX_LENGTH = 20;

export const REQUESTER_ROLES = ['student', 'staff'];
export const REJECTION_REASON_MIN_LENGTH = 10;
export const REJECTION_REASON_MAX_LENGTH = 500;

export const TERMINAL_REQUEST_STATUSES = ['Completed', 'Rejected', 'Cancelled'];

export const ALLOWED_STATUS_TRANSITIONS = {
  Submitted: {
    Cancelled: ['student', 'staff'],
    Assigned: ['admin'],
    Rejected: ['admin'],
  },
  Assigned: {
    Assigned: ['admin'],
    'In Progress': ['technician'],
  },
  'In Progress': {
    Assigned: ['admin'],
    Completed: ['technician'],
  },
  Completed: {},
  Rejected: {},
  Cancelled: {},
};

export const WORKER_ALLOWED_TRANSITIONS = {
  Assigned: 'In Progress',
  'In Progress': 'Completed',
};
