import React, { useState, useEffect } from 'react';
import { FerryShiftNote, FerryShiftNoteFormData, ShiftNoteType } from '../types';
import { shiftNoteApi } from '../api';
import './ShiftNotes.css';

const NOTE_TYPES: ShiftNoteType[] = [
  'Breakdown',
  'Medical Issue',
  'Vessel Maintenance',
  'Crew Change',
  'Close out Shift',
  'Delay',
  'Other',
];

interface ShiftNotesProps {
  shiftId: string;
  ferryId: string;
  addOnly?: boolean;
}

const ShiftNotes: React.FC<ShiftNotesProps> = ({ shiftId, ferryId, addOnly }) => {
  const [notes, setNotes] = useState<FerryShiftNote[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [noteType, setNoteType] = useState<ShiftNoteType>('Breakdown');
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    if (!addOnly) loadNotes();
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
      setShowAddForm(false);
    } catch (err) {
      setError('Failed to save note. Verify navigation property names in $metadata if this persists.');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDateTime = (date?: Date) => {
    if (!date) return '—';
    return date.toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const noteTypeClass = (type?: ShiftNoteType) =>
    type ? `note-type-${type.toLowerCase().replace(/\s+/g, '-')}` : '';

  return (
    <div className="shift-notes">
      <div className="shift-notes-header">
        <h4>Shift Notes</h4>
        <button
          type="button"
          className="add-note-btn"
          onClick={() => setShowAddForm(prev => !prev)}
          aria-expanded={showAddForm}
          aria-controls="add-note-form"
        >
          {showAddForm ? 'Cancel' : 'Add Note'}
        </button>
      </div>

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {showAddForm && (
        <form id="add-note-form" className="note-add-form" onSubmit={handleAdd} noValidate>
          <div className="note-form-row">
            <div className="form-group">
              <label htmlFor={`noteType-${shiftId}`}>Type *</label>
              <select
                id={`noteType-${shiftId}`}
                value={noteType}
                onChange={e => setNoteType(e.target.value as ShiftNoteType)}
                required
              >
                {NOTE_TYPES.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="form-group note-text-group">
              <label htmlFor={`noteText-${shiftId}`}>Note *</label>
              <textarea
                id={`noteText-${shiftId}`}
                value={noteText}
                onChange={e => setNoteText(e.target.value)}
                rows={2}
                placeholder="Enter note…"
                required
              />
            </div>
          </div>
          <button
            type="submit"
            className="submit-note-btn"
            disabled={submitting || !noteText.trim()}
          >
            {submitting ? 'Saving…' : 'Save Note'}
          </button>
        </form>
      )}

      {!addOnly && (loading ? (
        <p className="loading-text" role="status" aria-live="polite">Loading notes…</p>
      ) : notes.length === 0 ? (
        <p className="no-data">No notes for this shift.</p>
      ) : (
        <div role="region" aria-label="Shift notes">
          <dl className="staff-list">
            {notes.map(n => (
              <div key={n.id} className="staff-item">
                <dt>Type</dt>
                <dd><span className={`note-type-badge ${noteTypeClass(n.noteType)}`}>{n.noteType || '—'}</span></dd>
                <dt>Note</dt>
                <dd>{n.note}</dd>
                <dt>Date</dt>
                <dd className="note-date">{formatDateTime(n.createdAt)}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
};

export default ShiftNotes;
