import React, { useState, useEffect, useRef } from 'react';
import { Ferry, TripFormData, AbsCrewMember, ShiftLocation } from '../types';
import { ferryApi, tripApi, shiftPersonApi, systemUserApi } from '../api';
import ShiftNotes from './ShiftNotes';
import './TripForm.css';

/** Auto-format input toward HH:MM as the user types digits. */
const formatMilitaryTime = (raw: string): string => {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
};

/** Check if a time string is valid and complete (HH:MM format) */
const isValidTime = (time: string): boolean => {
  if (!time || time.length !== 5) return false;
  const match = time.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  return match !== null;
};

/** Increment or decrement time value based on cursor position */
const adjustTime = (currentTime: string, increment: boolean, cursorPosition: number): string => {
  if (!isValidTime(currentTime)) return currentTime;
  
  const [hours, minutes] = currentTime.split(':').map(Number);
  const isAdjustingHours = cursorPosition <= 2; // Cursor in hours section
  
  let newHours = hours;
  let newMinutes = minutes;
  
  if (isAdjustingHours) {
    newHours = increment ? (hours + 1) % 24 : (hours - 1 + 24) % 24;
  } else {
    newMinutes = increment ? (minutes + 1) % 60 : (minutes - 1 + 60) % 60;
  }
  
  return `${String(newHours).padStart(2, '0')}:${String(newMinutes).padStart(2, '0')}`;
};

const ROUTE_LOCATIONS: Record<ShiftLocation, [string, string]> = {
  'GALVESTON': ['Galveston', 'Port Bolivar'],
  'PORT ARANSAS': ['Port Aransas', 'Harbor Island'],
};

/** Per-location business rules — update here when requirements change. */
const LOCATION_CONFIG: Record<ShiftLocation, { environmentRequired: boolean }> = {
  'GALVESTON':    { environmentRequired: true },
  'PORT ARANSAS': { environmentRequired: false },
};

interface TripFormProps {
  onTripCreated: () => void;
  defaultFerryId?: string;
  shiftId?: string;
  shiftLocation?: ShiftLocation;
}

const TripForm: React.FC<TripFormProps> = ({ onTripCreated, defaultFerryId, shiftId, shiftLocation }) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [ferries, setFerries] = useState<Ferry[]>([]);
  const [absCrew, setAbsCrew] = useState<AbsCrewMember[]>([]);

  const routeLocations = ROUTE_LOCATIONS[shiftLocation ?? 'GALVESTON'];
  const { environmentRequired } = LOCATION_CONFIG[shiftLocation ?? 'GALVESTON'];
  
  // Get current date in YYYY-MM-DD format (local time, not UTC)
  const getCurrentDate = () => {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return local.toISOString().split('T')[0];
  };
  
  // Get current time in HH:MM format
  const getCurrentTime = () => {
    const now = new Date();
    return now.toTimeString().slice(0, 5);
  };
  
  const [departureDate, setDepartureDate] = useState(getCurrentDate());
  const [departureTime, setDepartureTime] = useState('');
  const [arrivalTime, setArrivalTime] = useState('');
  const [departureLocation, setDepartureLocation] = useState('');
  const [arrivalLocation, setArrivalLocation] = useState('');
  
  const [formData, setFormData] = useState<TripFormData>({
    ferryId: defaultFerryId || '',
    shiftId: shiftId || undefined,
    departureLocation: '',
    departureTime: '',
    arrivalLocation: '',
    arrivalTime: '',
    numberOfCars: 0,
    numberOfTrucks: 0,
    numberOfRVs: 0,
    totalVehiclesLeft: 0,
    numberOfPeopleWalking: 0,
    numberOfPeopleInVehicles: 0,
    tide: '',
    windDirection: '',
    windForce: 0,
    landing: 0,
    skyOc: 0,
    helmsmanId: '',
    stability: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [tripStarted, setTripStarted] = useState(false);
  const [savedTripId, setSavedTripId] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tripStartTimeRef = useRef<number | null>(null);

  const CACHE_KEY = `trip-in-progress-${shiftId || 'default'}`;

  /** Persist in-progress trip to localStorage */
  const cacheTripState = (id: string, startTime: number) => {
    const cache = {
      savedTripId: id,
      startTime,
      departureDate,
      departureTime,
      departureLocation,
      arrivalLocation,
      formData,
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  };

  /** Clear cached trip state */
  const clearTripCache = () => {
    localStorage.removeItem(CACHE_KEY);
  };

  /** Restore cached trip state on mount */
  useEffect(() => {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      try {
        const state = JSON.parse(cached);
        setSavedTripId(state.savedTripId);
        tripStartTimeRef.current = state.startTime;
        setDepartureDate(state.departureDate);
        setDepartureTime(state.departureTime);
        setDepartureLocation(state.departureLocation);
        setArrivalLocation(state.arrivalLocation);
        setFormData(state.formData);
        setTripStarted(true);
      } catch {
        clearTripCache();
      }
    }
  }, []);

  useEffect(() => {
    document.title = 'Log Trip — TxDOT Ferry Log';
    headingRef.current?.focus();
    return () => { document.title = 'TxDOT Ferry Log'; };
  }, []);

  useEffect(() => {
    if (tripStarted) {
      // Calculate initial elapsed from stored start time
      if (tripStartTimeRef.current) {
        setElapsedSeconds(Math.floor((Date.now() - tripStartTimeRef.current) / 1000));
      }
      timerRef.current = setInterval(() => {
        if (tripStartTimeRef.current) {
          setElapsedSeconds(Math.floor((Date.now() - tripStartTimeRef.current) / 1000));
        }
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setElapsedSeconds(0);
      tripStartTimeRef.current = null;
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [tripStarted]);

  useEffect(() => {
    loadFerries();
    loadLastTripLocation();
    if (shiftId) loadAbsCrew(shiftId);
  }, []);

  const loadAbsCrew = async (id: string) => {
    try {
      const [members, currentUser] = await Promise.all([
        shiftPersonApi.getByShift(id),
        systemUserApi.getCurrentUser(),
      ]);
      const crew = members
        .filter(m => m.abs)
        .map(m => ({ personId: m.personId, personName: m.personName || 'Unknown' }));
      setAbsCrew(crew);
      if (currentUser.id && crew.some(m => m.personId === currentUser.id)) {
        setFormData(prev => ({ ...prev, helmsmanId: currentUser.id }));
      }
    } catch (err) {
      console.error('Failed to load ABS crew:', err);
    }
  };

  const loadFerries = async () => {
    try {
      const data = await ferryApi.getAll();
      setFerries(data);
    } catch (err) {
      setError('Failed to load ferries');
      console.error(err);
    }
  };

  const loadLastTripLocation = async () => {
    try {
      // Get the most recent trip to determine the next location
      const trips = await tripApi.getAll();
      if (trips.length > 0) {
        // Sort by departure time to get the most recent
        const sortedTrips = trips.sort((a, b) => 
          new Date(b.departureTime).getTime() - new Date(a.departureTime).getTime()
        );
        const lastTrip = sortedTrips[0];
        // Next departure should be from the last trip's arrival location
        const nextLocation = lastTrip.arrivalLocation;
        const oppositeLocation = routeLocations[0] === nextLocation ? routeLocations[1] : routeLocations[0];
        setDepartureLocation(nextLocation);
        setArrivalLocation(oppositeLocation);
        setFormData(prev => ({
          ...prev,
          departureLocation: nextLocation,
          arrivalLocation: oppositeLocation
        }));
      }
    } catch (err) {
      console.error('Failed to load last trip location:', err);
      // If no trips found, user will need to select manually
    }
  };

  const handleLocationChange = (location: string) => {
    const opposite = routeLocations[0] === location ? routeLocations[1] : routeLocations[0];
    setDepartureLocation(location);
    setArrivalLocation(opposite);
    setFormData(prev => ({
      ...prev,
      departureLocation: location,
      arrivalLocation: opposite
    }));
  };

  const handleNumericBlur = (field: keyof TripFormData) => (e: React.FocusEvent<HTMLInputElement>) => {
    if (e.target.value === '') {
      setFormData(prev => ({ ...prev, [field]: 0 }));
    }
  };

  const handleSetCurrentTime = async () => {
    const currentTime = getCurrentTime();
    setDepartureTime(currentTime);
    const departureDateTime = new Date(`${departureDate}T${currentTime}`);
    const updatedFormData = {
      ...formData,
      departureTime: departureDateTime.toISOString()
    };
    setFormData(updatedFormData);

    // Save the trip record immediately
    setLoading(true);
    setError('');
    try {
      if (!updatedFormData.ferryId) {
        setError('Please select a ferry');
        setLoading(false);
        return;
      }
      // Use a placeholder arrival time (same as departure) — will be updated on End
      const tripToSave = {
        ...updatedFormData,
        arrivalTime: departureDateTime.toISOString(),
      };
      const created = await tripApi.create(tripToSave);
      const startTime = Date.now();
      setSavedTripId(created.id);
      tripStartTimeRef.current = startTime;
      setTripStarted(true);
      cacheTripState(created.id, startTime);
      onTripCreated();
    } catch (err) {
      setError('Failed to save trip on start');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  
  const handleSetArrivalTime = async () => {
    const currentTime = getCurrentTime();
    setArrivalTime(currentTime);
    const arrivalDateTime = new Date(`${departureDate}T${currentTime}`);
    setFormData(prev => ({
      ...prev,
      arrivalTime: arrivalDateTime.toISOString()
    }));

    // Update the saved trip with arrival time
    if (savedTripId) {
      setLoading(true);
      setError('');
      try {
        await tripApi.update(savedTripId, { arrivalTime: arrivalDateTime.toISOString() });
        onTripCreated();

        // Reset form for next trip
        clearTripCache();
        setTripStarted(false);
        setSavedTripId(null);
        setDepartureTime('');
        setArrivalTime('');
        setFormData(prev => ({
          ferryId: prev.ferryId,
          shiftId: prev.shiftId,
          departureLocation: prev.departureLocation,
          departureTime: '',
          arrivalLocation: prev.arrivalLocation,
          arrivalTime: '',
          numberOfCars: 0,
          numberOfTrucks: 0,
          numberOfRVs: 0,
          totalVehiclesLeft: 0,
          numberOfPeopleWalking: 0,
          numberOfPeopleInVehicles: 0,
          tide: '',
          windDirection: '',
          windForce: 0,
          landing: 0,
          skyOc: 0,
          helmsmanId: '',
          stability: false,
        }));
        await loadLastTripLocation();
      } catch (err) {
        setError('Failed to update arrival time');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  };
  
  const handleDepartureTimeChange = (raw: string) => {
    const time = formatMilitaryTime(raw);
    setDepartureTime(time);
    // Only update the ISO string if we have a valid complete time
    if (isValidTime(time) && departureDate) {
      const departureDateTime = new Date(`${departureDate}T${time}`);
      if (!isNaN(departureDateTime.getTime())) {
        setFormData(prev => ({
          ...prev,
          departureTime: departureDateTime.toISOString()
        }));
      }
    }
  };
  
  const handleArrivalTimeChange = (raw: string) => {
    const time = formatMilitaryTime(raw);
    setArrivalTime(time);
    // Only update the ISO string if we have a valid complete time
    if (isValidTime(time) && departureDate) {
      const arrivalDateTime = new Date(`${departureDate}T${time}`);
      if (!isNaN(arrivalDateTime.getTime())) {
        setFormData(prev => ({
          ...prev,
          arrivalTime: arrivalDateTime.toISOString()
        }));
      }
    }
  };
  
  const handleDepartureDateChange = (date: string) => {
    setDepartureDate(date);
    // Only update ISO strings if times are valid
    if (isValidTime(departureTime)) {
      const departureDateTime = new Date(`${date}T${departureTime}`);
      if (!isNaN(departureDateTime.getTime())) {
        setFormData(prev => ({
          ...prev,
          departureTime: departureDateTime.toISOString()
        }));
      }
    }
    if (isValidTime(arrivalTime)) {
      const arrivalDateTime = new Date(`${date}T${arrivalTime}`);
      if (!isNaN(arrivalDateTime.getTime())) {
        setFormData(prev => ({
          ...prev,
          arrivalTime: arrivalDateTime.toISOString()
        }));
      }
    }
  };

  const handleDepartureTimeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const input = e.currentTarget;
      const cursorPosition = input.selectionStart || 0;
      const newTime = adjustTime(departureTime, e.key === 'ArrowUp', cursorPosition);
      handleDepartureTimeChange(newTime);
      // Restore cursor position after state update
      setTimeout(() => {
        input.setSelectionRange(cursorPosition, cursorPosition);
      }, 0);
    }
  };

  const handleArrivalTimeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const input = e.currentTarget;
      const cursorPosition = input.selectionStart || 0;
      const newTime = adjustTime(arrivalTime, e.key === 'ArrowUp', cursorPosition);
      handleArrivalTimeChange(newTime);
      // Restore cursor position after state update
      setTimeout(() => {
        input.setSelectionRange(cursorPosition, cursorPosition);
      }, 0);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (!formData.ferryId) {
        setError('Please select a ferry');
        return;
      }

      await tripApi.create(formData);
      
      // Reload locations for next trip (it will auto-alternate)
      await loadLastTripLocation();
      
      // Reset form but keep ferry selection and updated locations
      setDepartureTime('');
      setArrivalTime('');
      setFormData(prev => ({
        ferryId: prev.ferryId,
        shiftId: prev.shiftId,
        departureLocation: prev.departureLocation,
        departureTime: '',
        arrivalLocation: prev.arrivalLocation,
        arrivalTime: '',
        numberOfCars: 0,
        numberOfTrucks: 0,
        numberOfRVs: 0,
        totalVehiclesLeft: 0,
        numberOfPeopleWalking: 0,
        numberOfPeopleInVehicles: 0,
        tide: '',
        windDirection: '',
        windForce: 0,
        landing: 0,
        skyOc: 0,
        helmsmanId: '',
        stability: false,
      }));
      
      onTripCreated();
    } catch (err) {
      setError('Failed to create trip');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="trip-form">
      <h2 ref={headingRef} tabIndex={-1}>Log Ferry Trip</h2>
      {error && <div className="error-message" role="alert">{error}</div>}
      
      <form id="trip-form" onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="ferry-select">Vessel:</label>
            <select
              id="ferry-select"
              value={formData.ferryId}
              onChange={(e) => setFormData({ ...formData, ferryId: e.target.value })}
              disabled={!!defaultFerryId || tripStarted}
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

          <div className="form-group">
            <label htmlFor="departure-date">Date:</label>
            <input
              id="departure-date"
              type="date"
              value={departureDate}
              onChange={(e) => handleDepartureDateChange(e.target.value)}
              disabled={!!defaultFerryId || tripStarted}
              required
            />
          </div>
        </div>

        <div className="location-section">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="departure-location">Departure From:</label>
              <select
                id="departure-location"
                value={departureLocation}
                onChange={(e) => handleLocationChange(e.target.value)}
                disabled={tripStarted}
                required
              >
                <option value="">Select location...</option>
                {routeLocations.map(loc => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="arrival-location">Arrival To:</label>
              <input
                id="arrival-location"
                type="text"
                value={arrivalLocation}
                readOnly
                aria-readonly="true"
                className="readonly-location"
              />
            </div>
          </div>
        </div>

        <div className="vehicles-section">
          <h3 className="section-title">Vehicle Count</h3>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="num-cars">Cars:</label>
              <input
                id="num-cars"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="0"
                value={formData.numberOfCars || ''}
                onChange={(e) => setFormData({ ...formData, numberOfCars: parseInt(e.target.value) || 0 })}
                onBlur={handleNumericBlur('numberOfCars')}
                disabled={tripStarted}
              />
            </div>

            <div className="form-group">
              <label htmlFor="num-trucks">Trucks:</label>
              <input
                id="num-trucks"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="0"
                value={formData.numberOfTrucks || ''}
                onChange={(e) => setFormData({ ...formData, numberOfTrucks: parseInt(e.target.value) || 0 })}
                onBlur={handleNumericBlur('numberOfTrucks')}
                disabled={tripStarted}
              />
            </div>

            <div className="form-group">
              <label htmlFor="num-rvs">RVs:</label>
              <input
                id="num-rvs"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="0"
                value={formData.numberOfRVs || ''}
                onChange={(e) => setFormData({ ...formData, numberOfRVs: parseInt(e.target.value) || 0 })}
                onBlur={handleNumericBlur('numberOfRVs')}
                disabled={tripStarted}
              />
            </div>
          </div>

        </div>

        <div className="passengers-section">
          <h3 className="section-title">Passengers</h3>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="people-walking">Walking ons:</label>
              <input
                id="people-walking"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="0"
                value={formData.numberOfPeopleWalking || ''}
                onChange={(e) => setFormData({ ...formData, numberOfPeopleWalking: parseInt(e.target.value) || 0 })}
                onBlur={handleNumericBlur('numberOfPeopleWalking')}
                disabled={tripStarted}
              />
            </div>

            <div className="form-group">
              <label htmlFor="people-in-vehicles">In Vehicles:</label>
              <input
                id="people-in-vehicles"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="0"
                value={formData.numberOfPeopleInVehicles || ''}
                onChange={(e) => setFormData({ ...formData, numberOfPeopleInVehicles: parseInt(e.target.value) || 0 })}
                onBlur={handleNumericBlur('numberOfPeopleInVehicles')}
                disabled={tripStarted}
              />
            </div>
          </div>
        </div>

        {environmentRequired && (
          <div className="environment-section">
            <h3 className="section-title">Environment</h3>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="tide-select">Tide: *</label>
                <select
                  id="tide-select"
                  value={formData.tide}
                  onChange={(e) => setFormData({ ...formData, tide: e.target.value })}
                  disabled={tripStarted}
                  required
                >
                  <option value="">Select tide...</option>
                  <option value="Ebb">Ebb</option>
                  <option value="Flood">Flood</option>
                  <option value="Slack">Slack</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="wind-direction-select">Wind Direction: *</label>
                <select
                  id="wind-direction-select"
                  value={formData.windDirection}
                  onChange={(e) => setFormData({ ...formData, windDirection: e.target.value })}
                  disabled={tripStarted}
                  required
                >
                  <option value="">Select wind direction...</option>
                  <option value="N">N</option>
                  <option value="NNE">NNE</option>
                  <option value="NE">NE</option>
                  <option value="NNW">NNW</option>
                  <option value="NW">NW</option>
                  <option value="E">E</option>
                  <option value="EEN">EEN</option>
                  <option value="EN">EN</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="wind-force">Wind Force: *</label>
                <input
                  id="wind-force"
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  min="0"
                  value={formData.windForce || ''}
                  onChange={(e) => setFormData({ ...formData, windForce: parseInt(e.target.value) || 0 })}
                  onBlur={handleNumericBlur('windForce')}
                  disabled={tripStarted}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="sky-oc">Sky OC: *</label>
                <input
                  id="sky-oc"
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  min="0"
                  value={formData.skyOc || ''}
                  onChange={(e) => setFormData({ ...formData, skyOc: parseInt(e.target.value) || 0 })}
                  onBlur={handleNumericBlur('skyOc')}
                  disabled={tripStarted}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="landing">Landing:</label>
              <input
                id="landing"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min="0"
                value={formData.landing || ''}
                onChange={(e) => setFormData({ ...formData, landing: parseInt(e.target.value) || 0 })}
                onBlur={handleNumericBlur('landing')}
                disabled={tripStarted}
              />
            </div>
          </div>
        )}

        {shiftId && (
          <div className="crew-section">
            <div className="form-row crew-form-row">
              <div className="form-group">
                <label htmlFor="helmsman-select">Helmsman:</label>
                <select
                  id="helmsman-select"
                  value={formData.helmsmanId || ''}
                  onChange={(e) => setFormData({ ...formData, helmsmanId: e.target.value })}
                  disabled={tripStarted}
                  required
                >
                  <option value="">
                    {absCrew.length === 0 ? 'No ABS crew on this shift' : '-- Select Helmsman --'}
                  </option>
                  {absCrew.map(m => (
                    <option key={m.personId} value={m.personId}>
                      {m.personName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group stability-group">
                <div className="checklist-item">
                  <span className="checklist-label">Vessel Stability</span>
                  <div className="yes-no-group" role="group" aria-label="Vessel Stability">
                    <button
                      type="button"
                      className={`yes-no-btn yes-btn${formData.stability === true ? ' active' : ''}`}
                      aria-pressed={formData.stability === true}
                      onClick={() => setFormData({ ...formData, stability: true })}
                      disabled={tripStarted}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      className={`yes-no-btn no-btn${formData.stability === false ? ' active' : ''}`}
                      aria-pressed={formData.stability === false}
                      onClick={() => setFormData({ ...formData, stability: false })}
                      disabled={tripStarted}
                    >
                      No
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="time-section">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="departure-time">Departure Time (24hr):</label>
              <div className="time-input-group">
                <input
                  id="departure-time"
                  type="text"
                  inputMode="numeric"
                  pattern="([01]\d|2[0-3]):[0-5]\d"
                  placeholder="HH:MM"
                  maxLength={5}
                  value={departureTime}
                  onChange={(e) => handleDepartureTimeChange(e.target.value)}
                  onKeyDown={handleDepartureTimeKeyDown}
                  disabled={tripStarted}
                  required
                />
                <button 
                  type="button" 
                  className="set-time-button start-button"
                  onClick={handleSetCurrentTime}
                  disabled={tripStarted || loading}
                  aria-label="Set departure time to current time"
                >
                  Start
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="arrival-time">Arrival Time (24hr):</label>
              <div className="time-input-group">
                <input
                  id="arrival-time"
                  type="text"
                  inputMode="numeric"
                  pattern="([01]\d|2[0-3]):[0-5]\d"
                  placeholder="HH:MM"
                  maxLength={5}
                  value={arrivalTime}
                  onChange={(e) => handleArrivalTimeChange(e.target.value)}
                  onKeyDown={handleArrivalTimeKeyDown}
                  required
                />
                <button 
                  type="button" 
                  className="set-time-button end-button"
                  onClick={handleSetArrivalTime}
                  disabled={loading}
                  aria-label="Set arrival time to current time"
                >
                  End
                </button>
              </div>
            </div>
          </div>

          {tripStarted && (
            <div className="elapsed-time" aria-live="polite" aria-atomic="true">
              Elapsed: {String(Math.floor(elapsedSeconds / 60)).padStart(2, '0')}:{String(elapsedSeconds % 60).padStart(2, '0')}
            </div>
          )}
        </div>

      </form>

      {shiftId && (
        <ShiftNotes shiftId={shiftId} ferryId={formData.ferryId || defaultFerryId || ''} addOnly />
      )}

      <button type="submit" form="trip-form" disabled={loading || tripStarted} className="submit-button">
        {loading ? 'Saving...' : tripStarted ? 'Trip In Progress' : 'Log Trip'}
      </button>
    </div>
  );
};

export default TripForm;
