import React, { useState, useEffect, useRef } from 'react';
import { Ferry, FerryInspectionFormData } from '../types';
import { ferryApi, inspectionApi } from '../api';
import './InspectionForm.css';

interface InspectionFormProps {
  onInspectionCreated: () => void;
  defaultFerryId?: string;
  shiftId?: string;
}

const INSPECTION_FIELDS: { key: keyof FerryInspectionFormData; label: string }[] = [
  { key: 'cleanliness',      label: 'Cleanliness' },
  { key: 'fireLifeEquip',    label: 'Fire Life Equip' },
  { key: 'navigationLights', label: 'Navigation Lights' },
  { key: 'steering',         label: 'Steering' },
  { key: 'generalAlarm',     label: 'General Alarm' },
  { key: 'shipWhistle',      label: 'Ship Whistle' },
  { key: 'radios',           label: 'Radios' },
  { key: 'radars',           label: 'Radars' },
];

const SERVICED_FIELDS: { key: keyof FerryInspectionFormData; label: string }[] = [
  { key: 'vesselServiced',   label: 'Vessel Serviced' },
  { key: 'sewagePumped',     label: 'Sewage Pumped' },
  { key: 'waterToppedOff',   label: 'Water Topped Off' },
];

const getLocalDateTimeString = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
};

const InspectionForm: React.FC<InspectionFormProps> = ({ onInspectionCreated, defaultFerryId, shiftId }) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [ferries, setFerries] = useState<Ferry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  const [formData, setFormData] = useState<FerryInspectionFormData>({
    ferryId: defaultFerryId || '',
    shiftId: shiftId || undefined,
    inspectionDate: getLocalDateTimeString(),
    cleanliness: false,
    fireLifeEquip: false,
    navigationLights: false,
    steering: false,
    generalAlarm: false,
    shipWhistle: false,
    radios: false,
    radars: false,
    vesselServiced: false,
    sewagePumped: false,
    waterToppedOff: false,
    fuelReceived: 0,
    notes: '',
  });

  useEffect(() => {
    document.title = 'Log Inspection — TxDOT Ferry Log';
    headingRef.current?.focus();
    return () => { document.title = 'TxDOT Ferry Log'; };
  }, []);

  useEffect(() => {
    loadFerries();
  }, []);

  const loadFerries = async () => {
    try {
      const data = await ferryApi.getAll();
      setFerries(data.filter(f => f.isActive));
    } catch (err) {
      setError('Failed to load ferries');
      console.error(err);
    }
  };

  const handleBooleanChange = (field: keyof FerryInspectionFormData, value: boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (!formData.ferryId) {
        setError('Please select a ferry');
        setLoading(false);
        return;
      }
      await inspectionApi.create(formData);

      // Reset form — keep ferry, shift, and reset date to now
      setFormData(prev => ({
        ferryId: prev.ferryId,
        shiftId: prev.shiftId,
        inspectionDate: getLocalDateTimeString(),
        cleanliness: false,
        fireLifeEquip: false,
        navigationLights: false,
        steering: false,
        generalAlarm: false,
        shipWhistle: false,
        radios: false,
        radars: false,
        vesselServiced: false,
        sewagePumped: false,
        waterToppedOff: false,
        fuelReceived: 0,
        notes: '',
      }));

      onInspectionCreated();
    } catch (err) {
      setError('Failed to save inspection');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="inspection-form">
      <h2 ref={headingRef} tabIndex={-1}>Log Ferry Inspection</h2>
      {error && <div className="error-message" role="alert">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-row">
          {/* Ferry selection */}
          <div className="form-group">
            <label htmlFor="insp-ferry-select">Vessel:</label>
            <select
              id="insp-ferry-select"
              value={formData.ferryId}
              onChange={(e) => setFormData({ ...formData, ferryId: e.target.value })}
              disabled={!!defaultFerryId}
              required
            >
              <option value="">Select a ferry...</option>
              {ferries.map(ferry => (
                <option key={ferry.id} value={ferry.id}>
                  {ferry.name}
                </option>
              ))}
            </select>
          </div>

          {/* Inspection Date */}
          <div className="form-group">
            <label htmlFor="insp-date">Inspection Date &amp; Time:</label>
            <input
              id="insp-date"
              type="datetime-local"
              value={formData.inspectionDate}
              onChange={(e) => setFormData({ ...formData, inspectionDate: e.target.value })}
              required
            />
          </div>
        </div>

        {/* Satisfaction Checklist */}
        <div className="inspection-section">
          <h3 className="section-title">Satisfaction Checklist</h3>
          <div className="checklist-grid">
            {INSPECTION_FIELDS.map(({ key, label }) => (
              <div key={key} className="checklist-item">
                <span className="checklist-label">{label}</span>
                <div className="yes-no-group" role="group" aria-label={label}>
                  <button
                    type="button"
                    className={`yes-no-btn yes-btn${formData[key] === true ? ' active' : ''}`}
                    onClick={() => handleBooleanChange(key, true)}
                    aria-pressed={formData[key] === true}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    className={`yes-no-btn no-btn${formData[key] === false ? ' active' : ''}`}
                    onClick={() => handleBooleanChange(key, false)}
                    aria-pressed={formData[key] === false}
                  >
                    No
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Serviced Items */}
        <div className="inspection-section">
          <h3 className="section-title">Serviced Items</h3>
          <div className="checklist-grid">
            {SERVICED_FIELDS.map(({ key, label }) => (
              <div key={key} className="checklist-item">
                <span className="checklist-label">{label}</span>
                <div className="yes-no-group" role="group" aria-label={label}>
                  <button
                    type="button"
                    className={`yes-no-btn yes-btn${formData[key] === true ? ' active' : ''}`}
                    onClick={() => handleBooleanChange(key, true)}
                    aria-pressed={formData[key] === true}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    className={`yes-no-btn no-btn${formData[key] === false ? ' active' : ''}`}
                    onClick={() => handleBooleanChange(key, false)}
                    aria-pressed={formData[key] === false}
                  >
                    No
                  </button>
                </div>
              </div>
            ))}
            <div className="checklist-item">
              <label htmlFor="fuel-received" className="checklist-label">Fuel Received (Gal)</label>
              <input
                id="fuel-received"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={formData.fuelReceived || ''}
                onChange={(e) => setFormData({ ...formData, fuelReceived: parseFloat(e.target.value) || 0 })}
                onBlur={(e) => { if (e.target.value === '') setFormData(prev => ({ ...prev, fuelReceived: 0 })); }}
                placeholder="0.00"
                className="fuel-input"
              />
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="form-group">
          <label htmlFor="insp-notes">Notes:</label>
          <textarea
            id="insp-notes"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={4}
            placeholder="Enter any additional notes..."
          />
        </div>

        <button type="submit" disabled={loading} className="submit-button">
          {loading ? 'Saving...' : 'Save Inspection'}
        </button>
      </form>
    </div>
  );
};

export default InspectionForm;
