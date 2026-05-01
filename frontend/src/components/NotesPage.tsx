import React, { useState, useEffect, useRef } from 'react';
import { FerryShiftNote, FerryShiftNoteFormData, ShiftNoteType } from '../types';
import { shiftNoteApi } from '../api';
import './NotesPage.css';

const NOTE_TYPES: ShiftNoteType[] = [
  'Breakdown',
  'Medical Issue',
  'Vessel Maintenance',
  'Crew Change',
  'Close out Shift',
  'Delay',
  'Other',
];

interface NotesPageProps {
  shiftId: string;
  ferryId: string;
}

const NotesPage: React.FC<NotesPageProps> = ({ shiftId, ferryId }) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [notes, setNotes] = useState<FerryShiftNote[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [noteType, setNoteType] = useState<ShiftNoteType>('Breakdown');
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    document.title = 'Shift Notes — TxDOT Ferry Log';
    headingRef.current?.focus();
    return () => { document.title = 'TxDOT Ferry Log'; };
  }, []);

  useEffect(() => {
    if (shiftId) loadNotes();
  }, [shiftId]);

  const loadNotes = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await shiftNoteApi.getByShift(shiftId);
      setNotes(data);
    } catch (err) {
      setError('Failed to load notes.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;

    setSubmitting(true);
    setError('');
    try {
      const autoId = `${noteType} - ${new Date().toLocaleDateString('en-US')}`;
      const data: FerryShiftNoteFormData = {
        noteId: autoId,
        note: noteText.trim(),
        noteType,
        shiftId,
        ferryId,
      };
      const created = await shiftNoteApi.create(data);
      setNotes(prev => [created, ...prev]);
      setNoteText('');
      setNoteType('Breakdown');
    } catch (err) {
      setError('Failed to save note. Verify navigation property names in $metadata if this persists.');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDateTime = (date?: Date) => {
    if (!date) return '—';
    return date.toLocaleString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const noteTypeClass = (type?: ShiftNoteType) =>
    type ? `note-type-${type.toLowerCase().replace(/\s+/g, '-')}` : '';

  if (!shiftId) {
    return (
      <div className="notes-page">
        <h2 ref={headingRef} tabIndex={-1}>Shift Notes</h2>
        <p className="no-shift-message">
          No active shift for today. Assign a shift first to add notes.
        </p>
      </div>
    );
  }

  return (
    <div className="notes-page">
      <h2 ref={headingRef} tabIndex={-1}>Shift Notes</h2>
      <p className="notes-page-subtitle">
        Add and review notes for the current shift.
      </p>

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {/* ── Add Note Form ──────────────────────────────────────────────── */}
      <section className="notes-add-section">
        <h3>Add Note</h3>
        <form className="notes-add-form" onSubmit={handleAdd} noValidate>
          <div className="notes-form-row">
            <div className="form-group">
              <label htmlFor="noteType">Note Type *</label>
              <select
                id="noteType"
                value={noteType}
                onChange={e => setNoteType(e.target.value as ShiftNoteType)}
                required
              >
                {NOTE_TYPES.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="form-group notes-text-group">
              <label htmlFor="noteText">Note *</label>
              <textarea
                id="noteText"
                value={noteText}
                onChange={e => setNoteText(e.target.value)}
                rows={3}
                placeholder="Describe the event or observation…"
                required
              />
            </div>
          </div>
          <button
            type="submit"
            className="submit-btn"
            disabled={submitting || !noteText.trim()}
          >
            {submitting ? 'Saving…' : 'Save Note'}
          </button>
        </form>
      </section>

      {/* ── Notes List ─────────────────────────────────────────────────── */}
      <section className="notes-list-section">
        <h3>Notes This Shift</h3>

        {loading ? (
          <p className="loading-text" role="status" aria-live="polite">Loading notes…</p>
        ) : notes.length === 0 ? (
          <p className="no-data">No notes recorded for this shift yet.</p>
        ) : (
          <div className="table-container">
            <table aria-label="Shift notes">
              <thead>
                <tr>
                  <th scope="col">Type</th>
                  <th scope="col">Note</th>
                  <th scope="col">Recorded</th>
                </tr>
              </thead>
              <tbody>
                {notes.map(n => (
                  <tr key={n.id}>
                    <td>
                      <span className={`note-type-badge ${noteTypeClass(n.noteType)}`}>
                        {n.noteType || '—'}
                      </span>
                    </td>
                    <td className="note-body">{n.note}</td>
                    <td className="note-date">{formatDateTime(n.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default NotesPage;
