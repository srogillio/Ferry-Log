import React, { useState, useEffect, useRef } from 'react';
import { Trip, Ferry, TripFormData } from '../types';
import { ferryApi } from '../api';
import './TripEditModal.css';

interface TripEditModalProps {
  trip: Trip;
  onSave: (id: string, data: Partial<TripFormData>) => Promise<void>;
  onClose: () => void;
}

/** Convert a Date to "YYYY-MM-DDTHH:MM" in LOCAL time for <input type="datetime-local"> */
const toLocalDateTimeInput = (d: Date): string => {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};

const TripEditModal: React.FC<TripEditModalProps> = ({ trip, onSave, onClose }) => {
  const [ferries, setFerries] = useState<Ferry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const modalRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<Element | null>(null);

  const [formData, setFormData] = useState({
    ferryId: trip.ferryId,
    departureLocation: trip.departureLocation,
    departureTime: toLocalDateTimeInput(new Date(trip.departureTime)),
    arrivalLocation: trip.arrivalLocation,
    arrivalTime: toLocalDateTimeInput(new Date(trip.arrivalTime)),
    numberOfCars: trip.numberOfCars,
    numberOfTrucks: trip.numberOfTrucks,
    numberOfRVs: trip.numberOfRVs,
    totalVehiclesLeft: trip.totalVehiclesLeft,
    numberOfPeopleWalking: trip.numberOfPeopleWalking,
    numberOfPeopleInVehicles: trip.numberOfPeopleInVehicles,
  });

  useEffect(() => {
    loadFerries();
  }, []);

  useEffect(() => {
    previouslyFocusedRef.current = document.activeElement;
    const firstFocusable = modalRef.current?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    firstFocusable?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab') return;
      const focusable = modalRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      (previouslyFocusedRef.current as HTMLElement)?.focus();
    };
  }, [onClose]);

  const loadFerries = async () => {
    try {
      const data = await ferryApi.getAll();
      setFerries(data);
    } catch (err) {
      setError('Failed to load ferries');
      console.error(err);
    }
  };

  const handleNumericBlur = (field: string) => (e: React.FocusEvent<HTMLInputElement>) => {
    if (e.target.value === '') {
      setFormData(prev => ({ ...prev, [field]: 0 }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const updateData: Partial<TripFormData> = {
        ferryId: formData.ferryId,
        departureLocation: formData.departureLocation,
        departureTime: new Date(formData.departureTime).toISOString(),
        arrivalLocation: formData.arrivalLocation,
        arrivalTime: new Date(formData.arrivalTime).toISOString(),
        numberOfCars: formData.numberOfCars,
        numberOfTrucks: formData.numberOfTrucks,
        numberOfRVs: formData.numberOfRVs,
        totalVehiclesLeft: formData.totalVehiclesLeft,
        numberOfPeopleWalking: formData.numberOfPeopleWalking,
        numberOfPeopleInVehicles: formData.numberOfPeopleInVehicles,
      };

      await onSave(trip.id, updateData);
      onClose();
    } catch (err) {
      setError('Failed to update trip');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        ref={modalRef}
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-trip-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="edit-trip-title">Edit Trip</h2>
          <button className="close-button" onClick={onClose} aria-label="Close dialog">&times;</button>
        </div>

        {error && <div className="error-message" role="alert">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="edit-ferry-select">Ferry Vessel:</label>
              <select
                id="edit-ferry-select"
                value={formData.ferryId}
                onChange={(e) => setFormData({ ...formData, ferryId: e.target.value })}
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
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="edit-from-location">From Location:</label>
              <select
                id="edit-from-location"
                value={formData.departureLocation}
                onChange={(e) => setFormData({ ...formData, departureLocation: e.target.value })}
                required
              >
                <option value="">Select location...</option>
                <option value="Galveston">Galveston</option>
                <option value="Port Bolivar">Port Bolivar</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="edit-to-location">To Location:</label>
              <select
                id="edit-to-location"
                value={formData.arrivalLocation}
                onChange={(e) => setFormData({ ...formData, arrivalLocation: e.target.value })}
                required
              >
                <option value="">Select location...</option>
                <option value="Galveston">Galveston</option>
                <option value="Port Bolivar">Port Bolivar</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="edit-departure-time">Departure Time:</label>
              <input
                id="edit-departure-time"
                type="datetime-local"
                value={formData.departureTime}
                onChange={(e) => setFormData({ ...formData, departureTime: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="edit-arrival-time">Arrival Time:</label>
              <input
                id="edit-arrival-time"
                type="datetime-local"
                value={formData.arrivalTime}
                onChange={(e) => setFormData({ ...formData, arrivalTime: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="edit-num-cars">Cars:</label>
              <input
                id="edit-num-cars"
                type="number"
                min="0"
                value={formData.numberOfCars}
                onChange={(e) => setFormData({ ...formData, numberOfCars: parseInt(e.target.value) || 0 })}
                onBlur={handleNumericBlur('numberOfCars')}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="edit-num-trucks">Trucks:</label>
              <input
                id="edit-num-trucks"
                type="number"
                min="0"
                value={formData.numberOfTrucks}
                onChange={(e) => setFormData({ ...formData, numberOfTrucks: parseInt(e.target.value) || 0 })}
                onBlur={handleNumericBlur('numberOfTrucks')}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="edit-num-rvs">RVs:</label>
              <input
                id="edit-num-rvs"
                type="number"
                min="0"
                value={formData.numberOfRVs}
                onChange={(e) => setFormData({ ...formData, numberOfRVs: parseInt(e.target.value) || 0 })}
                onBlur={handleNumericBlur('numberOfRVs')}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="edit-vehicles-left">Total Vehicles Left:</label>
              <input
                id="edit-vehicles-left"
                type="number"
                min="0"
                value={formData.totalVehiclesLeft}
                onChange={(e) => setFormData({ ...formData, totalVehiclesLeft: parseInt(e.target.value) || 0 })}
                onBlur={handleNumericBlur('totalVehiclesLeft')}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="edit-people-walking">People Walking:</label>
              <input
                id="edit-people-walking"
                type="number"
                min="0"
                value={formData.numberOfPeopleWalking}
                onChange={(e) => setFormData({ ...formData, numberOfPeopleWalking: parseInt(e.target.value) || 0 })}
                onBlur={handleNumericBlur('numberOfPeopleWalking')}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="edit-people-in-vehicles">People In Vehicles:</label>
              <input
                id="edit-people-in-vehicles"
                type="number"
                min="0"
                value={formData.numberOfPeopleInVehicles}
                onChange={(e) => setFormData({ ...formData, numberOfPeopleInVehicles: parseInt(e.target.value) || 0 })}
                onBlur={handleNumericBlur('numberOfPeopleInVehicles')}
                required
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="cancel-button" disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="save-button" disabled={loading}>
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TripEditModal;
