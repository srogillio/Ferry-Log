import React, { useState, useEffect, useRef } from 'react';
import {
  Ferry,
  FerryShift,
  FerryPersonShift,
  FerryShiftFilters,
  ShiftLocation,
  ShiftStatus,
} from '../types';
import { ferryApi, shiftApi, shiftPersonApi } from '../api';
import ShiftNotes from './ShiftNotes';
import './ShiftList.css';

const ShiftList: React.FC = () => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [shifts, setShifts] = useState<FerryShift[]>([]);
  const [ferries, setFerries] = useState<Ferry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expandedShiftId, setExpandedShiftId] = useState<string | null>(null);
  const [personShifts, setPersonShifts] = useState<Record<string, FerryPersonShift[]>>({});
  const [loadingPersonShifts, setLoadingPersonShifts] = useState<Record<string, boolean>>({});

  const [filters, setFilters] = useState<FerryShiftFilters>({});

  useEffect(() => {
    document.title = 'Shift History — TxDOT Ferry Log';
    headingRef.current?.focus();
    return () => { document.title = 'TxDOT Ferry Log'; };
  }, []);

  useEffect(() => {
    ferryApi.getAll().then(setFerries).catch(console.error);
  }, []);

  useEffect(() => {
    loadShifts();
  }, [filters]);

  const loadShifts = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await shiftApi.getAll(filters);
      setShifts(data);
    } catch (err) {
      setError('Failed to load shifts.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleExpand = async (shiftId: string) => {
    if (expandedShiftId === shiftId) {
      setExpandedShiftId(null);
      return;
    }
    setExpandedShiftId(shiftId);
    if (!personShifts[shiftId]) {
      setLoadingPersonShifts(prev => ({ ...prev, [shiftId]: true }));
      try {
        const data = await shiftPersonApi.getByShift(shiftId);
        setPersonShifts(prev => ({ ...prev, [shiftId]: data }));
      } catch (err) {
        console.error(`Failed to load staff for shift ${shiftId}:`, err);
      } finally {
        setLoadingPersonShifts(prev => ({ ...prev, [shiftId]: false }));
      }
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  const formatTime = (timeStr: string) => {
    if (!timeStr) return '—';
    const [h, m] = timeStr.split(':');
    return `${h.padStart(2, '0')}:${m}`;
  };

  const getStatusClass = (status: ShiftStatus) => {
    switch (status) {
      case 'Scheduled':   return 'status-scheduled';
      case 'In Progress': return 'status-in-progress';
      case 'Completed':   return 'status-completed';
      case 'Cancelled':   return 'status-cancelled';
      default:            return '';
    }
  };

  const handleFilterChange = (field: keyof FerryShiftFilters, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value || undefined }));
  };

  return (
    <div className="shift-list">
      <h2 ref={headingRef} tabIndex={-1}>Shift History</h2>

      {/* Filters */}
      <div className="shift-filters">
        <div className="filter-group">
          <label htmlFor="filterLocation">Location</label>
          <select
            id="filterLocation"
            value={filters.location || ''}
            onChange={e => handleFilterChange('location', e.target.value as ShiftLocation)}
          >
            <option value="">All Locations</option>
            <option value="GALVESTON">Galveston</option>
            <option value="PORT ARANSAS">Port Aransas</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filterStatus">Status</label>
          <select
            id="filterStatus"
            value={filters.status || ''}
            onChange={e => handleFilterChange('status', e.target.value as ShiftStatus)}
          >
            <option value="">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filterStartDate">From Date</label>
          <input
            id="filterStartDate"
            type="date"
            value={filters.startDate || ''}
            onChange={e => handleFilterChange('startDate', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label htmlFor="filterEndDate">To Date</label>
          <input
            id="filterEndDate"
            type="date"
            value={filters.endDate || ''}
            onChange={e => handleFilterChange('endDate', e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p className="loading-text" role="status" aria-live="polite">Loading shifts…</p>
      ) : shifts.length === 0 ? (
        <p className="no-data">No shifts found.</p>
      ) : (
        <div className="table-container">
          <table aria-label="Ferry shift history">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Start</th>
                <th scope="col">End</th>
                <th scope="col">Location</th>
                <th scope="col">Ferry</th>
                <th scope="col">Status</th>
                <th scope="col">Notes</th>
                <th scope="col">Staff</th>
              </tr>
            </thead>
            <tbody>
              {shifts.map(shift => (
                <React.Fragment key={shift.id}>
                  <tr className="shift-row">
                    <td>{formatDate(shift.shiftDate)}</td>
                    <td>{formatTime(shift.shiftStartTime)}</td>
                    <td>{formatTime(shift.shiftEndTime)}</td>
                    <td>
                      {shift.location === 'GALVESTON' ? 'Galveston' : 'Port Aransas'}
                    </td>
                    <td>{shift.ferryName || ferries.find(f => f.id === shift.ferryId)?.name || shift.ferryId}</td>
                    <td>
                      <span className={`status-badge ${getStatusClass(shift.status)}`}>
                        {shift.status}
                      </span>
                    </td>
                    <td>{shift.notes || '—'}</td>
                    <td>
                      <button
                        className="expand-btn"
                        onClick={() => handleToggleExpand(shift.id)}
                        aria-expanded={expandedShiftId === shift.id}
                        aria-controls={`staff-${shift.id}`}
                      >
                        {expandedShiftId === shift.id ? 'Hide Details' : 'View Details'}
                      </button>
                    </td>
                  </tr>

                  {expandedShiftId === shift.id && (
                    <tr id={`staff-${shift.id}`} className="staff-row">
                      <td colSpan={8}>
                        {/* ── Assigned Staff ─────────────────────────── */}
                        <h4 className="expanded-section-title">Assigned Staff</h4>
                        {loadingPersonShifts[shift.id] ? (
                          <p className="loading-text" role="status" aria-live="polite">Loading staff…</p>
                        ) : (personShifts[shift.id] ?? []).length === 0 ? (
                          <p className="no-data">No staff assigned.</p>
                        ) : (
                          <div role="region" aria-label="Assigned staff">
                            <dl className="staff-list">
                              {(personShifts[shift.id] ?? []).map(ps => (
                                <div key={ps.id} className="staff-item">
                                  <dt>Name</dt><dd>{ps.personName || ps.personId}</dd>
                                  <dt>Role</dt><dd>{ps.role}</dd>
                                  <dt>Notes</dt><dd>{ps.notes || '—'}</dd>
                                </div>
                              ))}
                            </dl>
                          </div>
                        )}

                        {/* ── Shift Notes ────────────────────────────── */}
                        <ShiftNotes shiftId={shift.id} ferryId={shift.ferryId} />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ShiftList;
