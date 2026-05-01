import React, { useState, useEffect } from 'react';
import {
  Ferry,
  FerryShift,
  FerryPersonShift,
  ShiftLocation,
  ShiftStatus,
  ShiftRole,
  FerryShiftFormData,
  CrewTemplate,
} from '../types';
import { ferryApi, systemUserApi, shiftApi, shiftPersonApi, crewTemplateApi, crewTemplateMemberApi } from '../api';
import './ShiftForm.css';

interface ShiftFormProps {
  onShiftCreated: () => void;
  currentShiftId?: string;
}

interface PersonAssignment {
  personId: string;
  personName: string;
  personJobTitle: string;
  role: ShiftRole;
  notes: string;
}

interface RoleSection {
  title: string;
  role: ShiftRole;
  maxCount: number;
  jobTitleFilter?: string;
}

const ROLE_SECTIONS: RoleSection[] = [
  { title: 'Captain', role: 'Captain', maxCount: 2, jobTitleFilter: 'Captain' },
  { title: 'Deckhand', role: 'Deckhand', maxCount: 5, jobTitleFilter: 'Deckhand' },
  { title: 'Engineer', role: 'Engineer', maxCount: 2, jobTitleFilter: 'Engineer' },
  { title: 'Other', role: 'Other', maxCount: 2 },
];

const SHIFT_STATUSES: ShiftStatus[] = [
  'Scheduled',
  'In Progress',
  'Completed',
  'Cancelled',
];

const getLocalDateString = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().slice(0, 10);
};

const getCurrentTimeString = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

const formatMilitaryTime = (raw: string): string => {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
};

const isValidTime = (time: string): boolean => {
  if (!time || time.length !== 5) return false;
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
};

const adjustTime = (currentTime: string, increment: boolean, cursorPosition: number): string => {
  if (!isValidTime(currentTime)) return currentTime;
  const [hours, minutes] = currentTime.split(':').map(Number);
  const isAdjustingHours = cursorPosition <= 2;
  const newHours = isAdjustingHours ? (increment ? (hours + 1) % 24 : (hours - 1 + 24) % 24) : hours;
  const newMinutes = isAdjustingHours ? minutes : (increment ? (minutes + 1) % 60 : (minutes - 1 + 60) % 60);
  return `${String(newHours).padStart(2, '0')}:${String(newMinutes).padStart(2, '0')}`;
};

type ShiftHeaderData = Omit<FerryShiftFormData, 'supervisorId'>;
type FormMode = 'create' | 'manage';

const ShiftForm: React.FC<ShiftFormProps> = ({ onShiftCreated, currentShiftId }) => {
  const [ferries, setFerries] = useState<Ferry[]>([]);
  const [eligibleEmployees, setEligibleEmployees] = useState<
    { id: string; name: string; jobTitle: string; abs: boolean }[]
  >([]);
  const [assignments, setAssignments] = useState<PersonAssignment[]>([]);
  const [supervisorId, setSupervisorId] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [sectionErrors, setSectionErrors] = useState<Record<string, string>>({});

  // Crew template state
  const [crewTemplates, setCrewTemplates] = useState<CrewTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [loadingTemplate, setLoadingTemplate] = useState(false);

  // Manage mode state
  const [mode, setMode] = useState<FormMode>('create');
  const [savedShift, setSavedShift] = useState<FerryShift | null>(null);
  const [savedPersonShifts, setSavedPersonShifts] = useState<FerryPersonShift[]>([]);
  const [crewEndTimes, setCrewEndTimes] = useState<Record<string, string>>({});
  const [savingShiftEndTime, setSavingShiftEndTime] = useState(false);
  const [savingCrewIds, setSavingCrewIds] = useState<Set<string>>(new Set());
  const [addingCrew, setAddingCrew] = useState(false);

  const [formData, setFormData] = useState<ShiftHeaderData>({
    shiftDate: getLocalDateString(),
    shiftStartTime: '06:00',
    shiftEndTime: '14:00',
    location: 'GALVESTON',
    ferryId: '',
    status: 'Scheduled',
    notes: '',
  });

  // Auto-clear success message after 3 seconds
  useEffect(() => {
    if (!successMessage) return;
    const t = setTimeout(() => setSuccessMessage(''), 3000);
    return () => clearTimeout(t);
  }, [successMessage]);

  useEffect(() => {
    loadInitialData();
  }, []);

  // Load manage mode when a saved shift ID is provided
  useEffect(() => {
    if (currentShiftId) {
      loadManageMode(currentShiftId);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentShiftId]);

  // Reload employees on location change — create mode only
  useEffect(() => {
    if (mode !== 'create') return;
    loadEligibleEmployees(formData.location);
    setAssignments([]);
    setSectionErrors({});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.location, mode]);

  // Clear ferry selection if it doesn't match the current location
  useEffect(() => {
    if (mode !== 'create' || !formData.ferryId) return;
    const selected = ferries.find(f => f.id === formData.ferryId);
    if (selected && selected.location !== formData.location) {
      setFormData(prev => ({ ...prev, ferryId: '' }));
    }
  }, [formData.location, formData.ferryId, ferries, mode]);

  const ferriesAtLocation = ferries.filter(f => f.location === formData.location);

  const loadInitialData = async () => {
    try {
      const [ferriesData, currentUser] = await Promise.all([
        ferryApi.getAll(),
        systemUserApi.getCurrentUser(),
      ]);
      setFerries(ferriesData.filter(f => f.isActive));
      setSupervisorId(currentUser.id);

      if (currentUser.id) {
        const templates = await crewTemplateApi.getByCurrentUser(currentUser.id);
        setCrewTemplates(templates);
      }
    } catch (err) {
      setError('Failed to load initial data. Please refresh the page.');
      console.error(err);
    }
  };

  const loadManageMode = async (shiftId: string) => {
    setLoading(true);
    setError('');
    try {
      const [shift, personShifts] = await Promise.all([
        shiftApi.getById(shiftId),
        shiftPersonApi.getByShift(shiftId),
      ]);

      setSavedShift(shift);
      setSavedPersonShifts(personShifts);

      // Seed editable end times from saved actualEnd (fall back to shift end time)
      const endTimes: Record<string, string> = {};
      personShifts.forEach(ps => {
        endTimes[ps.id] = ps.actualEnd || shift.shiftEndTime;
      });
      setCrewEndTimes(endTimes);

      // Mirror saved shift into formData so end-time input is pre-populated
      setFormData(prev => ({
        ...prev,
        shiftDate: shift.shiftDate,
        shiftStartTime: shift.shiftStartTime,
        shiftEndTime: shift.shiftEndTime,
        location: shift.location,
        ferryId: shift.ferryId,
        status: shift.status,
        notes: shift.notes || '',
      }));

      setMode('manage');
      await loadEligibleEmployees(shift.location);
    } catch (err) {
      setError('Failed to load shift details. Please refresh the page.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadEligibleEmployees = async (location: ShiftLocation) => {
    setLoadingEmployees(true);
    try {
      const employees = await systemUserApi.getByLocation(location);
      setEligibleEmployees(employees);
    } catch (err) {
      setError('Failed to load employees for the selected location.');
      console.error(err);
    } finally {
      setLoadingEmployees(false);
    }
  };

  const handleFieldChange = (field: keyof ShiftHeaderData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleLoadTemplate = async (templateId: string) => {
    setSelectedTemplateId(templateId);
    if (!templateId) return;

    setLoadingTemplate(true);
    setError('');
    try {
      const members = await crewTemplateMemberApi.getByTemplate(templateId);
      const templateAssignments: PersonAssignment[] = members.map(m => ({
        personId: m.personId,
        personName: m.personName || 'Unknown',
        personJobTitle: m.personJobTitle || '',
        role: m.role,
        notes: m.notes || '',
      }));
      setAssignments(templateAssignments);
      setSectionErrors({});
    } catch (err) {
      setError('Failed to load crew template. Please try again.');
      console.error(err);
    } finally {
      setLoadingTemplate(false);
    }
  };

  const handleAddAssignment = (
    personId: string,
    role: ShiftRole,
    notes: string,
    sectionKey: string
  ) => {
    setSectionErrors(prev => ({ ...prev, [sectionKey]: '' }));
    if (!personId) return;

    if (assignments.some(a => a.personId === personId)) {
      setSectionErrors(prev => ({
        ...prev,
        [sectionKey]: 'This employee is already assigned to this shift.',
      }));
      return;
    }

    const employee = eligibleEmployees.find(e => e.id === personId);
    if (!employee) return;

    setAssignments(prev => [
      ...prev,
      { personId, personName: employee.name, personJobTitle: employee.jobTitle, role, notes },
    ]);
  };

  const handleRemoveAssignment = (personId: string) => {
    setAssignments(prev => prev.filter(a => a.personId !== personId));
  };

  // ── Manage mode actions ────────────────────────────────────────────────────

  const handleUpdateShiftEndTime = async () => {
    if (!savedShift || !isValidTime(formData.shiftEndTime)) return;
    setSavingShiftEndTime(true);
    setError('');
    try {
      const updated = await shiftApi.update(savedShift.id, { shiftEndTime: formData.shiftEndTime });
      setSavedShift(updated);
      setSuccessMessage('Shift end time updated.');
    } catch (err) {
      setError('Failed to update shift end time. Please try again.');
      console.error(err);
    } finally {
      setSavingShiftEndTime(false);
    }
  };

  const handleSaveCrewEndTime = async (personShiftId: string) => {
    const newEnd = crewEndTimes[personShiftId];
    if (!isValidTime(newEnd)) return;

    setSavingCrewIds(prev => new Set(prev).add(personShiftId));
    setError('');
    try {
      await shiftPersonApi.update(personShiftId, { actualEnd: newEnd });
      setSavedPersonShifts(prev =>
        prev.map(ps => ps.id === personShiftId ? { ...ps, actualEnd: newEnd } : ps)
      );
      setSuccessMessage('End time saved.');
    } catch (err) {
      setError('Failed to save crew end time. Please try again.');
      console.error(err);
    } finally {
      setSavingCrewIds(prev => {
        const next = new Set(prev);
        next.delete(personShiftId);
        return next;
      });
    }
  };

  const handleAddCrewInManageMode = async (
    personId: string,
    role: ShiftRole,
    notes: string,
    sectionKey: string,
    actualStart: string
  ) => {
    if (!savedShift || !personId) return;

    if (savedPersonShifts.some(ps => ps.personId === personId)) {
      setSectionErrors(prev => ({
        ...prev,
        [sectionKey]: 'This employee is already assigned to this shift.',
      }));
      return;
    }

    setSectionErrors(prev => ({ ...prev, [sectionKey]: '' }));
    setAddingCrew(true);
    setError('');
    try {
      const newPs = await shiftPersonApi.create({
        shiftId: savedShift.id,
        personId,
        role,
        notes,
        actualStart,
        actualEnd: savedShift.shiftEndTime,
      });
      const employee = eligibleEmployees.find(e => e.id === personId);
      const fullPs: FerryPersonShift = {
        ...newPs,
        personName: employee?.name,
        personJobTitle: employee?.jobTitle,
      };
      setSavedPersonShifts(prev => [...prev, fullPs]);
      setCrewEndTimes(prev => ({ ...prev, [newPs.id]: savedShift.shiftEndTime }));
      setSuccessMessage('Crew member added.');
    } catch (err) {
      setError('Failed to add crew member. Please try again.');
      console.error(err);
    } finally {
      setAddingCrew(false);
    }
  };

  // ── Helpers ────────────────────────────────────────────────────────────────

  const getFilteredEmployees = (section: RoleSection) => {
    return eligibleEmployees.filter(e => {
      if (assignments.some(a => a.personId === e.id)) return false;
      if (section.jobTitleFilter) {
        return e.jobTitle.toLowerCase().includes(section.jobTitleFilter.toLowerCase());
      }
      return true;
    });
  };

  const getRoleAssignments = (role: ShiftRole) => assignments.filter(a => a.role === role);

  // ── Submit (create mode) ──────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSectionErrors({});

    if (!formData.ferryId) { setError('Please select a ferry.'); return; }
    if (!supervisorId) { setError('Unable to identify the current user. Please refresh.'); return; }
    if (assignments.length === 0) { setError('Please assign at least one employee to this shift.'); return; }
    if (formData.shiftStartTime >= formData.shiftEndTime) {
      setError('Shift end time must be after start time.');
      return;
    }

    setLoading(true);
    try {
      const shiftData: FerryShiftFormData = { ...formData, supervisorId };
      const createdShift = await shiftApi.create(shiftData);

      for (const a of assignments) {
        await shiftPersonApi.create({
          shiftId: createdShift.id,
          personId: a.personId,
          role: a.role,
          notes: a.notes,
          actualStart: formData.shiftStartTime,
          actualEnd: formData.shiftEndTime,
        });
      }

      setFormData(prev => ({
        shiftDate: getLocalDateString(),
        shiftStartTime: '06:00',
        shiftEndTime: '14:00',
        location: prev.location,
        ferryId: prev.ferryId,
        status: 'Scheduled',
        notes: '',
      }));
      setAssignments([]);
      setSectionErrors({});
      setSuccessMessage('Shift created successfully.');
      onShiftCreated();
    } catch (err) {
      setError('Failed to save shift. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ── Role section component ────────────────────────────────────────────────

  const RoleSectionComponent: React.FC<{ section: RoleSection }> = ({ section }) => {
    const [pendingPersonId, setPendingPersonId] = React.useState('');
    const [pendingNotes, setPendingNotes] = React.useState('');
    const [pendingActualStart, setPendingActualStart] = React.useState(getCurrentTimeString);
    const sectionKey = section.role;

    // ── Manage mode ──
    if (mode === 'manage') {
      const sectionPersonShifts = savedPersonShifts.filter(ps => ps.role === section.role);
      const filteredEmployees = eligibleEmployees.filter(e => {
        if (savedPersonShifts.some(ps => ps.personId === e.id)) return false;
        if (section.jobTitleFilter) {
          return e.jobTitle.toLowerCase().includes(section.jobTitleFilter.toLowerCase());
        }
        return true;
      });
      const canAddMore = sectionPersonShifts.length < section.maxCount;

      const handleManageAdd = () => {
        if (!pendingPersonId || !isValidTime(pendingActualStart)) return;
        handleAddCrewInManageMode(pendingPersonId, section.role, pendingNotes, sectionKey, pendingActualStart);
        setPendingPersonId('');
        setPendingNotes('');
        setPendingActualStart('');
      };

      return (
        <div className="role-section">
          <h4 className="role-section-title">
            {section.title} ({sectionPersonShifts.length}/{section.maxCount})
            {section.jobTitleFilter && (
              <span className="role-filter-hint">
                {' '}— Must have "{section.jobTitleFilter}" in job title
              </span>
            )}
          </h4>

          {sectionErrors[sectionKey] && (
            <div className="error-message" role="alert">
              {sectionErrors[sectionKey]}
            </div>
          )}

          {sectionPersonShifts.length > 0 ? (
            <div className="assignment-list">
              <table aria-label={`${section.title} assignments`}>
                <thead>
                  <tr>
                    <th scope="col">Employee</th>
                    <th scope="col">Job Title</th>
                    <th scope="col">Actual End</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {sectionPersonShifts.map(ps => {
                    const currentEnd = crewEndTimes[ps.id] ?? ps.actualEnd ?? savedShift?.shiftEndTime ?? '';
                    const savedEnd = ps.actualEnd ?? savedShift?.shiftEndTime ?? '';
                    const isDirty = currentEnd !== savedEnd;
                    const isSaving = savingCrewIds.has(ps.id);
                    return (
                      <tr key={ps.id}>
                        <td>{ps.personName}</td>
                        <td>{ps.personJobTitle}</td>
                        <td>
                          <input
                            type="text"
                            inputMode="numeric"
                            className="inline-time-input"
                            value={currentEnd}
                            onChange={e =>
                              setCrewEndTimes(prev => ({
                                ...prev,
                                [ps.id]: formatMilitaryTime(e.target.value),
                              }))
                            }
                            onKeyDown={e => {
                              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                                e.preventDefault();
                                const input = e.currentTarget;
                                const cursor = input.selectionStart || 0;
                                const newTime = adjustTime(currentEnd, e.key === 'ArrowUp', cursor);
                                setCrewEndTimes(prev => ({ ...prev, [ps.id]: newTime }));
                                setTimeout(() => input.setSelectionRange(cursor, cursor), 0);
                              }
                            }}
                            maxLength={5}
                            placeholder="HH:MM"
                            aria-label={`Actual end time for ${ps.personName}`}
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="save-crew-end-btn"
                            onClick={() => handleSaveCrewEndTime(ps.id)}
                            disabled={isSaving || !isDirty || !isValidTime(currentEnd)}
                          >
                            {isSaving ? 'Saving…' : 'Save'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="no-assignments">No {section.title.toLowerCase()}s assigned.</p>
          )}

          {canAddMore && (
            <div className="assignment-builder">
              <div className="assignment-inputs">
                <div className="form-group">
                  <label htmlFor={`${sectionKey}-person`}>Add {section.title}</label>
                  <select
                    id={`${sectionKey}-person`}
                    value={pendingPersonId}
                    onChange={e => setPendingPersonId(e.target.value)}
                    disabled={loadingEmployees || addingCrew}
                  >
                    <option value="">
                      {loadingEmployees
                        ? 'Loading employees…'
                        : filteredEmployees.length === 0
                        ? 'No eligible employees available'
                        : '-- Select Employee --'}
                    </option>
                    {filteredEmployees.map(e => (
                      <option key={e.id} value={e.id}>
                        {e.name} — {e.jobTitle}{e.abs ? ' (ABS)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor={`${sectionKey}-actual-start`}>Actual Start * (24hr)</label>
                  <input
                    id={`${sectionKey}-actual-start`}
                    type="text"
                    inputMode="numeric"
                    pattern="([01]\d|2[0-3]):[0-5]\d"
                    placeholder="HH:MM"
                    maxLength={5}
                    value={pendingActualStart}
                    onChange={e => setPendingActualStart(formatMilitaryTime(e.target.value))}
                    onKeyDown={e => {
                      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                        e.preventDefault();
                        const input = e.currentTarget;
                        const cursor = input.selectionStart || 0;
                        const newTime = adjustTime(pendingActualStart, e.key === 'ArrowUp', cursor);
                        setPendingActualStart(newTime);
                        setTimeout(() => input.setSelectionRange(cursor, cursor), 0);
                      }
                    }}
                    disabled={addingCrew}
                  />
                </div>
                <div className="form-group assignment-notes-group">
                  <label htmlFor={`${sectionKey}-notes`}>Notes (optional)</label>
                  <input
                    id={`${sectionKey}-notes`}
                    type="text"
                    value={pendingNotes}
                    onChange={e => setPendingNotes(e.target.value)}
                    placeholder="Assignment notes…"
                    disabled={addingCrew}
                  />
                </div>
              </div>
              <button
                type="button"
                className="add-assignment-btn"
                onClick={handleManageAdd}
                disabled={!pendingPersonId || !isValidTime(pendingActualStart) || loadingEmployees || addingCrew}
              >
                {addingCrew ? 'Adding…' : '+ Add'}
              </button>
            </div>
          )}
        </div>
      );
    }

    // ── Create mode ──
    const roleAssignments = getRoleAssignments(section.role);
    const filteredEmployees = getFilteredEmployees(section);
    const canAddMore = roleAssignments.length < section.maxCount;

    const handleAdd = () => {
      if (!pendingPersonId) return;
      handleAddAssignment(pendingPersonId, section.role, pendingNotes, sectionKey);
      setPendingPersonId('');
      setPendingNotes('');
    };

    return (
      <div className="role-section">
        <h4 className="role-section-title">
          {section.title} ({roleAssignments.length}/{section.maxCount})
          {section.jobTitleFilter && (
            <span className="role-filter-hint">
              {' '}— Must have "{section.jobTitleFilter}" in job title
            </span>
          )}
        </h4>

        {sectionErrors[sectionKey] && (
          <div className="error-message" role="alert">
            {sectionErrors[sectionKey]}
          </div>
        )}

        {canAddMore && (
          <div className="assignment-builder">
            <div className="assignment-inputs">
              <div className="form-group">
                <label htmlFor={`${sectionKey}-person`}>Employee</label>
                <select
                  id={`${sectionKey}-person`}
                  value={pendingPersonId}
                  onChange={e => setPendingPersonId(e.target.value)}
                  disabled={loadingEmployees}
                >
                  <option value="">
                    {loadingEmployees
                      ? 'Loading employees…'
                      : filteredEmployees.length === 0
                      ? 'No eligible employees available'
                      : '-- Select Employee --'}
                  </option>
                  {filteredEmployees.map(e => (
                    <option key={e.id} value={e.id}>
                      {e.name} — {e.jobTitle}{e.abs ? ' (ABS)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group assignment-notes-group">
                <label htmlFor={`${sectionKey}-notes`}>Notes (optional)</label>
                <input
                  id={`${sectionKey}-notes`}
                  type="text"
                  value={pendingNotes}
                  onChange={e => setPendingNotes(e.target.value)}
                  placeholder="Assignment notes…"
                />
              </div>
            </div>
            <button
              type="button"
              className="add-assignment-btn"
              onClick={handleAdd}
              disabled={!pendingPersonId || loadingEmployees}
            >
              + Add
            </button>
          </div>
        )}

        {roleAssignments.length > 0 ? (
          <div className="assignment-list">
            <table aria-label={`${section.title} assignments`}>
              <thead>
                <tr>
                  <th scope="col">Employee</th>
                  <th scope="col">Job Title</th>
                  <th scope="col">Notes</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {roleAssignments.map(a => (
                  <tr key={a.personId}>
                    <td>{a.personName}</td>
                    <td>{a.personJobTitle}</td>
                    <td>{a.notes || '—'}</td>
                    <td>
                      <button
                        type="button"
                        className="remove-assignment-btn"
                        onClick={() => handleRemoveAssignment(a.personId)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="no-assignments">No {section.title.toLowerCase()}s assigned yet.</p>
        )}
      </div>
    );
  };

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading && currentShiftId && mode === 'create') {
    return (
      <div className="shift-form">
        <p>Loading shift…</p>
      </div>
    );
  }

  return (
    <div className="shift-form">
      <h2>{mode === 'manage' ? 'Manage Current Shift' : 'Assign Ferry Shift'}</h2>

      {successMessage && (
        <div className="success-message" role="status">
          {successMessage}
        </div>
      )}

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {/* ── Manage mode ──────────────────────────────────────────────────── */}
      {mode === 'manage' && savedShift && (
        <>
          <div className="shift-locked-banner" role="note">
            This shift has been saved. Only the shift end time, crew additions, and individual
            crew end times can be changed.
          </div>

          {/* Shift Details — locked */}
          <div className="shift-section">
            <h3 className="section-title">Shift Details</h3>

            <div className="form-row">
              <div className="form-group">
                <label>Shift Date</label>
                <div className="locked-value">{savedShift.shiftDate}</div>
              </div>
              <div className="form-group">
                <label>Start Time</label>
                <div className="locked-value">{savedShift.shiftStartTime}</div>
              </div>
              <div className="form-group">
                <label htmlFor="manageShiftEndTime">End Time (24hr)</label>
                <div className="end-time-editor">
                  <input
                    id="manageShiftEndTime"
                    type="text"
                    inputMode="numeric"
                    pattern="([01]\d|2[0-3]):[0-5]\d"
                    placeholder="HH:MM"
                    maxLength={5}
                    value={formData.shiftEndTime}
                    onChange={e => handleFieldChange('shiftEndTime', formatMilitaryTime(e.target.value))}
                    onKeyDown={e => {
                      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                        e.preventDefault();
                        const input = e.currentTarget;
                        const cursor = input.selectionStart || 0;
                        const newTime = adjustTime(formData.shiftEndTime, e.key === 'ArrowUp', cursor);
                        handleFieldChange('shiftEndTime', newTime);
                        setTimeout(() => input.setSelectionRange(cursor, cursor), 0);
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="update-end-time-btn"
                    onClick={handleUpdateShiftEndTime}
                    disabled={
                      savingShiftEndTime ||
                      !isValidTime(formData.shiftEndTime) ||
                      formData.shiftEndTime === savedShift.shiftEndTime
                    }
                  >
                    {savingShiftEndTime ? 'Saving…' : 'Update'}
                  </button>
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Location</label>
                <div className="locked-value">
                  {savedShift.location === 'GALVESTON' ? 'Galveston' : 'Port Aransas'}
                </div>
              </div>
              <div className="form-group">
                <label>Ferry</label>
                <div className="locked-value">
                  {ferries.find(f => f.id === savedShift.ferryId)?.name ?? savedShift.ferryId}
                </div>
              </div>
              <div className="form-group">
                <label>Status</label>
                <div className="locked-value">{savedShift.status}</div>
              </div>
            </div>

            {savedShift.notes && (
              <div className="form-group">
                <label>Notes</label>
                <div className="locked-value locked-value--multiline">{savedShift.notes}</div>
              </div>
            )}
          </div>

          {/* Employee Assignments — locked list + add crew */}
          <div className="shift-section">
            <h3 className="section-title">Employee Assignments</h3>
            {ROLE_SECTIONS.map(section => (
              <RoleSectionComponent key={section.role} section={section} />
            ))}
          </div>
        </>
      )}

      {/* ── Create mode ──────────────────────────────────────────────────── */}
      {mode === 'create' && (
        <form onSubmit={handleSubmit} noValidate>
          <div className="shift-section">
            <h3 className="section-title">Shift Details</h3>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="shiftDate">Shift Date *</label>
                <input
                  id="shiftDate"
                  type="date"
                  value={formData.shiftDate}
                  onChange={e => handleFieldChange('shiftDate', e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="shiftStartTime">Start Time * (24hr)</label>
                <input
                  id="shiftStartTime"
                  type="text"
                  inputMode="numeric"
                  pattern="([01]\d|2[0-3]):[0-5]\d"
                  placeholder="HH:MM"
                  maxLength={5}
                  value={formData.shiftStartTime}
                  onChange={e => handleFieldChange('shiftStartTime', formatMilitaryTime(e.target.value))}
                  onKeyDown={e => {
                    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                      e.preventDefault();
                      const input = e.currentTarget;
                      const cursor = input.selectionStart || 0;
                      const newTime = adjustTime(formData.shiftStartTime, e.key === 'ArrowUp', cursor);
                      handleFieldChange('shiftStartTime', newTime);
                      setTimeout(() => input.setSelectionRange(cursor, cursor), 0);
                    }
                  }}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="shiftEndTime">End Time * (24hr)</label>
                <input
                  id="shiftEndTime"
                  type="text"
                  inputMode="numeric"
                  pattern="([01]\d|2[0-3]):[0-5]\d"
                  placeholder="HH:MM"
                  maxLength={5}
                  value={formData.shiftEndTime}
                  onChange={e => handleFieldChange('shiftEndTime', formatMilitaryTime(e.target.value))}
                  onKeyDown={e => {
                    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                      e.preventDefault();
                      const input = e.currentTarget;
                      const cursor = input.selectionStart || 0;
                      const newTime = adjustTime(formData.shiftEndTime, e.key === 'ArrowUp', cursor);
                      handleFieldChange('shiftEndTime', newTime);
                      setTimeout(() => input.setSelectionRange(cursor, cursor), 0);
                    }
                  }}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="location">Location *</label>
                <select
                  id="location"
                  value={formData.location}
                  onChange={e => handleFieldChange('location', e.target.value as ShiftLocation)}
                  required
                >
                  <option value="GALVESTON">Galveston</option>
                  <option value="PORT ARANSAS">Port Aransas</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="ferryId">Ferry *</label>
                <select
                  id="ferryId"
                  value={formData.ferryId}
                  onChange={e => handleFieldChange('ferryId', e.target.value)}
                  required
                >
                  <option value="">
                    {ferriesAtLocation.length === 0
                      ? 'No ferries at this location'
                      : '-- Select Ferry --'}
                  </option>
                  {ferriesAtLocation.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="status">Status *</label>
                <select
                  id="status"
                  value={formData.status}
                  onChange={e => handleFieldChange('status', e.target.value as ShiftStatus)}
                  required
                >
                  {SHIFT_STATUSES.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="notes">Notes</label>
              <textarea
                id="notes"
                value={formData.notes}
                onChange={e => handleFieldChange('notes', e.target.value)}
                rows={3}
                placeholder="Optional shift notes..."
              />
            </div>
          </div>

          <div className="shift-section">
            <h3 className="section-title">Employee Assignments</h3>

            {crewTemplates.length > 0 && (
              <div className="template-selector">
                <div className="form-group" style={{ maxWidth: '400px' }}>
                  <label htmlFor="crewTemplate">Load Crew Template</label>
                  <select
                    id="crewTemplate"
                    value={selectedTemplateId}
                    onChange={e => handleLoadTemplate(e.target.value)}
                    disabled={loadingTemplate}
                  >
                    <option value="">-- Select a Crew Template --</option>
                    {crewTemplates.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name}{t.description ? ` — ${t.description}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                {loadingTemplate && <p className="loading-text">Loading template…</p>}
              </div>
            )}

            <p className="section-hint">
              Showing employees with a job title starting with &ldquo;Ferry&rdquo; located in{' '}
              <strong>
                {formData.location === 'GALVESTON' ? 'Galveston' : 'Port Aransas'}
              </strong>
              .
            </p>

            {ROLE_SECTIONS.map(section => (
              <RoleSectionComponent key={section.role} section={section} />
            ))}
          </div>

          <button
            type="submit"
            className="submit-btn"
            disabled={loading || assignments.length === 0}
          >
            {loading ? 'Saving…' : 'Save Shift'}
          </button>
        </form>
      )}
    </div>
  );
};

export default ShiftForm;
