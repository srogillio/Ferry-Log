export type ShiftLocation = 'GALVESTON' | 'PORT ARANSAS';
export const ShiftLocationValues: ShiftLocation[] = ['GALVESTON', 'PORT ARANSAS'];

export type ShiftStatus = 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
export const ShiftStatusValues: ShiftStatus[] = ['Scheduled', 'In Progress', 'Completed', 'Cancelled'];

export type ShiftRole =
  | 'Captain'
  | 'Relief Captain'
  | 'Deckhand'
  | 'Engineer'
  | 'Maintenance Tech'
  | 'Dispatcher'
  | 'Other';
export const ShiftRoleValues: ShiftRole[] = [
  'Captain',
  'Relief Captain',
  'Deckhand',
  'Engineer',
  'Maintenance Tech',
  'Dispatcher',
  'Other',
];

export type ShiftNoteType =
  | 'Breakdown'
  | 'Medical Issue'
  | 'Vessel Maintenance'
  | 'Crew Change'
  | 'Close out Shift'
  | 'Delay'
  | 'Other';
export const ShiftNoteTypeValues: ShiftNoteType[] = [
  'Breakdown',
  'Medical Issue',
  'Vessel Maintenance',
  'Crew Change',
  'Close out Shift',
  'Delay',
  'Other',
];
