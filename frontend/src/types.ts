// Crew member with ABS qualification (used by TripForm helmsman selector)
export interface AbsCrewMember {
  personId: string;
  personName: string;
}

// Ferry types
export interface Ferry {
  id: string; // Dataverse uses GUIDs
  name: string;
  isActive: boolean;
  location?: ShiftLocation;
  createdAt?: Date;
  updatedAt?: Date;
}

// Trip types
export interface Trip {
  id: string; // Dataverse uses GUIDs
  ferryId: string;
  ferryName?: string;
  departureLocation: string;
  departureTime: Date;
  arrivalLocation: string;
  arrivalTime: Date;
  numberOfCars: number;
  numberOfTrucks: number;
  numberOfRVs: number;
  totalVehiclesLeft: number;
  numberOfPeopleWalking: number;
  numberOfPeopleInVehicles: number;
  tide?: string;
  windDirection?: string;
  windForce?: number;
  landing?: number;
  skyOc?: number;
  helmsmanId?: string;
  helmsmanName?: string;
  stability?: boolean;
  createdAt?: Date;
}

// Summary statistics
export interface TripSummary {
  totalTrips: number;
  totalCars: number;
  totalTrucks: number;
  totalRVs: number;
  totalVehicles: number;
  totalPeopleWalking: number;
  totalPeopleInVehicles: number;
  totalPeople: number;
}

// Filter parameters
export interface TripFilters {
  ferryId?: string;
  startDate?: string;
  endDate?: string;
}

// Form data type for trip creation/update
export interface TripFormData {
  ferryId: string;
  shiftId?: string;
  departureLocation: string;
  departureTime: string;
  arrivalLocation: string;
  arrivalTime: string;
  numberOfCars: number;
  numberOfTrucks: number;
  numberOfRVs: number;
  totalVehiclesLeft: number;
  numberOfPeopleWalking: number;
  numberOfPeopleInVehicles: number;
  tide: string;
  windDirection: string;
  windForce: number;
  landing: number;
  skyOc: number;
  helmsmanId?: string;
  stability?: boolean;
}

// Ferry Inspection types
export interface FerryInspection {
  id: string;
  ferryId: string;
  ferryName?: string;
  inspectedById: string;
  inspectedByName?: string;
  inspectionDate: Date;
  cleanliness: boolean;
  fireLifeEquip: boolean;
  navigationLights: boolean;
  steering: boolean;
  generalAlarm: boolean;
  shipWhistle: boolean;
  radios: boolean;
  radars: boolean;
  vesselServiced: boolean;
  sewagePumped: boolean;
  waterToppedOff: boolean;
  fuelReceived: number;
  notes: string;
  createdAt?: Date;
}

// Form data type for inspection creation
export interface FerryInspectionFormData {
  ferryId: string;
  shiftId?: string;
  inspectionDate: string;
  cleanliness: boolean;
  fireLifeEquip: boolean;
  navigationLights: boolean;
  steering: boolean;
  generalAlarm: boolean;
  shipWhistle: boolean;
  radios: boolean;
  radars: boolean;
  vesselServiced: boolean;
  sewagePumped: boolean;
  waterToppedOff: boolean;
  fuelReceived: number;
  notes: string;
}

// Filter parameters for inspections
export interface FerryInspectionFilters {
  ferryId?: string;
  startDate?: string;
  endDate?: string;
}

// ─── Ferry Shift types ──────────────────────────────────────────────────────

export type ShiftLocation = 'GALVESTON' | 'PORT ARANSAS';

export type ShiftStatus = 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';

export type ShiftRole =
  | 'Captain'
  | 'Relief Captain'
  | 'Deckhand'
  | 'Engineer'
  | 'Maintenance Tech'
  | 'Dispatcher'
  | 'Other';

// Shift header record
export interface FerryShift {
  id: string;
  shiftDate: string;       // YYYY-MM-DD
  shiftStartTime: string;  // HH:mm
  shiftEndTime: string;    // HH:mm
  location: ShiftLocation;
  ferryId: string;
  ferryName?: string;
  supervisorId: string;
  supervisorName?: string;
  status: ShiftStatus;
  notes?: string;
  createdAt?: Date;
}

// Form payload for creating/updating a shift header
export interface FerryShiftFormData {
  shiftDate: string;
  shiftStartTime: string;
  shiftEndTime: string;
  location: ShiftLocation;
  ferryId: string;
  supervisorId: string;
  status: ShiftStatus;
  notes: string;
}

// Person-shift detail record
export interface FerryPersonShift {
  id: string;
  shiftId: string;
  personId: string;
  personName?: string;
  personJobTitle?: string;
  role: ShiftRole;
  notes?: string;
  actualStart?: string; // HH:mm
  actualEnd?: string;   // HH:mm
  abs?: boolean;
  createdAt?: Date;
}

// Form payload for creating a person-shift assignment
export interface FerryPersonShiftFormData {
  shiftId: string;
  personId: string;
  role: ShiftRole;
  notes: string;
  actualStart: string; // HH:mm
  actualEnd: string;   // HH:mm
}

// Filters for querying shifts
export interface FerryShiftFilters {
  ferryId?: string;
  location?: ShiftLocation;
  startDate?: string;
  endDate?: string;
  status?: ShiftStatus;
  supervisorId?: string;
}

// ─── Ferry Shift Notes types ────────────────────────────────────────────────

export type ShiftNoteType =
  | 'Breakdown'
  | 'Medical Issue'
  | 'Vessel Maintenance'
  | 'Crew Change'
  | 'Close out Shift'
  | 'Delay'
  | 'Other';

export interface FerryShiftNote {
  id: string;
  noteId: string;           // crf0d_noteid — primary name/display identifier
  note: string;             // crf0d_note — body text
  noteType?: ShiftNoteType; // crf0d_notetype
  shiftId: string;          // _crf0d_shiftid_value
  shiftName?: string;
  ferryId?: string;         // _crf0d_ferryid_value
  ferryName?: string;
  createdAt?: Date;
}

export interface FerryShiftNoteFormData {
  noteId: string;
  note: string;
  noteType: ShiftNoteType;
  shiftId: string;
  ferryId: string;
}

// ─── Crew Template types ────────────────────────────────────────────────────

// Crew template header record
export interface CrewTemplate {
  id: string;
  name: string;
  description?: string;
  captainId: string;
  captainName?: string;
  createdAt?: Date;
}

// Form payload for creating/updating a crew template header
export interface CrewTemplateFormData {
  name: string;
  description: string;
  captainId: string;
}

// Crew template member record
export interface CrewTemplateMember {
  id: string;
  crewTemplateId: string;
  personId: string;
  personName?: string;
  personJobTitle?: string;
  role: ShiftRole;
  notes?: string;
}

// Form payload for creating a crew template member
export interface CrewTemplateMemberFormData {
  crewTemplateId: string;
  personId: string;
  role: ShiftRole;
  notes: string;
}
