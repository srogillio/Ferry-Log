import axios, { AxiosInstance } from 'axios';
import {
  Ferry,
  Trip,
  TripSummary,
  TripFormData,
  TripFilters,
  FerryInspection,
  FerryInspectionFormData,
  FerryInspectionFilters,
  FerryShift,
  FerryShiftFormData,
  FerryPersonShift,
  FerryPersonShiftFormData,
  FerryShiftFilters,
  ShiftLocation,
  CrewTemplate,
  CrewTemplateFormData,
  CrewTemplateMember,
  CrewTemplateMemberFormData,
  FerryShiftNote,
  FerryShiftNoteFormData,
} from './types';
import { acquireApiAccessToken } from './auth/tokenProvider';

const baseURL = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';

export const http: AxiosInstance = axios.create({ baseURL });

http.interceptors.request.use(async (config) => {
  const token = await acquireApiAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const reviveTrip = (t: any): Trip => ({
  ...t,
  departureTime: new Date(t.departureTime),
  arrivalTime: new Date(t.arrivalTime),
  createdAt: t.createdAt ? new Date(t.createdAt) : undefined,
});

const reviveFerry = (f: any): Ferry => ({
  ...f,
  createdAt: f.createdAt ? new Date(f.createdAt) : undefined,
  updatedAt: f.updatedAt ? new Date(f.updatedAt) : undefined,
});

const reviveInspection = (i: any): FerryInspection => ({
  ...i,
  inspectionDate: new Date(i.inspectionDate),
  createdAt: i.createdAt ? new Date(i.createdAt) : undefined,
});

const reviveShift = (s: any): FerryShift => ({
  ...s,
  createdAt: s.createdAt ? new Date(s.createdAt) : undefined,
});

const revivePersonShift = (p: any): FerryPersonShift => ({
  ...p,
  createdAt: p.createdAt ? new Date(p.createdAt) : undefined,
});

const reviveCrewTemplate = (c: any): CrewTemplate => ({
  ...c,
  createdAt: c.createdAt ? new Date(c.createdAt) : undefined,
});

const reviveShiftNote = (n: any): FerryShiftNote => ({
  ...n,
  createdAt: n.createdAt ? new Date(n.createdAt) : undefined,
});

export const ferryApi = {
  getAll: async (): Promise<Ferry[]> => {
    const { data } = await http.get<any[]>('/ferries');
    return data.map(reviveFerry);
  },
  getById: async (id: string): Promise<Ferry> => {
    const { data } = await http.get<any>(`/ferries/${id}`);
    return reviveFerry(data);
  },
  create: async (name: string): Promise<Ferry> => {
    const { data } = await http.post<any>('/ferries', { name, isActive: true });
    return reviveFerry(data);
  },
  update: async (id: string, payload: Partial<Ferry>): Promise<Ferry> => {
    const { data } = await http.put<any>(`/ferries/${id}`, payload);
    return reviveFerry(data);
  },
  delete: async (id: string): Promise<void> => {
    await http.delete(`/ferries/${id}`);
  },
};

export const tripApi = {
  getAll: async (filters?: TripFilters): Promise<Trip[]> => {
    const { data } = await http.get<any[]>('/trips', { params: filters });
    return data.map(reviveTrip);
  },
  getById: async (id: string): Promise<Trip> => {
    const { data } = await http.get<any>(`/trips/${id}`);
    return reviveTrip(data);
  },
  create: async (payload: TripFormData): Promise<Trip> => {
    const { data } = await http.post<any>('/trips', payload);
    return reviveTrip(data);
  },
  update: async (id: string, payload: Partial<TripFormData>): Promise<Trip> => {
    const { data } = await http.put<any>(`/trips/${id}`, payload);
    return reviveTrip(data);
  },
  delete: async (id: string): Promise<void> => {
    await http.delete(`/trips/${id}`);
  },
  getSummary: async (filters?: TripFilters): Promise<TripSummary> => {
    const { data } = await http.get<TripSummary>('/trips/summary', { params: filters });
    return data;
  },
};

export const systemUserApi = {
  getCurrentUser: async (): Promise<{ id: string; name: string }> => {
    const { data } = await http.get<{ id: string; name: string }>('/users/me');
    return data;
  },
  getAll: async (): Promise<{ id: string; name: string }[]> => {
    const { data } = await http.get<{ id: string; name: string }[]>('/users');
    return data;
  },
  getByLocation: async (
    location: ShiftLocation
  ): Promise<{ id: string; name: string; jobTitle: string; abs: boolean }[]> => {
    const { data } = await http.get<{ id: string; name: string; jobTitle: string; abs: boolean }[]>(
      '/employees',
      { params: { location } }
    );
    return data;
  },
};

export const inspectionApi = {
  getAll: async (filters?: FerryInspectionFilters): Promise<FerryInspection[]> => {
    const { data } = await http.get<any[]>('/inspections', { params: filters });
    return data.map(reviveInspection);
  },
  create: async (payload: FerryInspectionFormData): Promise<FerryInspection> => {
    const { data } = await http.post<any>('/inspections', payload);
    return reviveInspection(data);
  },
  delete: async (id: string): Promise<void> => {
    await http.delete(`/inspections/${id}`);
  },
};

export const shiftApi = {
  getAll: async (filters?: FerryShiftFilters): Promise<FerryShift[]> => {
    const { data } = await http.get<any[]>('/shifts', { params: filters });
    return data.map(reviveShift);
  },
  getById: async (id: string): Promise<FerryShift> => {
    const { data } = await http.get<any>(`/shifts/${id}`);
    return reviveShift(data);
  },
  create: async (payload: FerryShiftFormData): Promise<FerryShift> => {
    const { data } = await http.post<any>('/shifts', payload);
    return reviveShift(data);
  },
  update: async (id: string, payload: Partial<FerryShiftFormData>): Promise<FerryShift> => {
    const { data } = await http.put<any>(`/shifts/${id}`, payload);
    return reviveShift(data);
  },
  delete: async (id: string): Promise<void> => {
    await http.delete(`/shifts/${id}`);
  },
};

export const shiftPersonApi = {
  getByShift: async (shiftId: string): Promise<FerryPersonShift[]> => {
    const { data } = await http.get<any[]>(`/shifts/${shiftId}/persons`);
    return data.map(revivePersonShift);
  },
  create: async (payload: FerryPersonShiftFormData): Promise<FerryPersonShift> => {
    const { data } = await http.post<any>('/shift-persons', payload);
    return revivePersonShift(data);
  },
  update: async (
    id: string,
    payload: { actualStart?: string; actualEnd?: string; notes?: string }
  ): Promise<void> => {
    await http.put(`/shift-persons/${id}`, payload);
  },
  delete: async (id: string): Promise<void> => {
    await http.delete(`/shift-persons/${id}`);
  },
};

export const crewTemplateApi = {
  getByCurrentUser: async (captainId: string): Promise<CrewTemplate[]> => {
    const { data } = await http.get<any[]>('/crew-templates', { params: { captainId } });
    return data.map(reviveCrewTemplate);
  },
  create: async (payload: CrewTemplateFormData): Promise<CrewTemplate> => {
    const { data } = await http.post<any>('/crew-templates', payload);
    return reviveCrewTemplate(data);
  },
  update: async (id: string, payload: Partial<CrewTemplateFormData>): Promise<CrewTemplate> => {
    const { data } = await http.put<any>(`/crew-templates/${id}`, payload);
    return reviveCrewTemplate(data);
  },
  delete: async (id: string): Promise<void> => {
    await http.delete(`/crew-templates/${id}`);
  },
};

export const crewTemplateMemberApi = {
  getByTemplate: async (templateId: string): Promise<CrewTemplateMember[]> => {
    const { data } = await http.get<CrewTemplateMember[]>(
      `/crew-templates/${templateId}/members`
    );
    return data;
  },
  create: async (payload: CrewTemplateMemberFormData): Promise<CrewTemplateMember> => {
    const { data } = await http.post<CrewTemplateMember>('/crew-template-members', payload);
    return data;
  },
  delete: async (id: string): Promise<void> => {
    await http.delete(`/crew-template-members/${id}`);
  },
};

export const shiftNoteApi = {
  getByShift: async (shiftId: string): Promise<FerryShiftNote[]> => {
    const { data } = await http.get<any[]>(`/shifts/${shiftId}/notes`);
    return data.map(reviveShiftNote);
  },
  create: async (payload: FerryShiftNoteFormData): Promise<FerryShiftNote> => {
    const { data } = await http.post<any>('/shift-notes', payload);
    return reviveShiftNote(data);
  },
  delete: async (id: string): Promise<void> => {
    await http.delete(`/shift-notes/${id}`);
  },
};
