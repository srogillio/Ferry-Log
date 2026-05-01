import React, { useState, useEffect, useCallback, useRef } from 'react';
import TripList from './TripList';
import TripEditModal from './TripEditModal';
import { Trip, Ferry, TripFormData } from '../types';
import { tripApi, ferryApi } from '../api';
import './LogsPage.css';

interface LogsPageProps {
  ferryId?: string;
}

function LogsPage({ ferryId }: LogsPageProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [ferries, setFerries] = useState<Ferry[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);

  const getTodayDate = () => {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return local.toISOString().split('T')[0];
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const today = getTodayDate();
      const params = {
        ...(ferryId ? { ferryId } : {}),
        startDate: `${today}T00:00:00Z`,
        endDate: `${today}T23:59:59Z`,
      };
      const tripsData = await tripApi.getAll(params);
      setTrips(tripsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }, [ferryId]);

  // Enrich trips with ferry names
  const enrichedTrips = React.useMemo(() => {
    return trips.map(trip => ({
      ...trip,
      ferryName: ferries.find(f => f.id === trip.ferryId)?.name
    }));
  }, [trips, ferries]);

  useEffect(() => {
    document.title = 'Trip History — TxDOT Ferry Log';
    headingRef.current?.focus();
    return () => { document.title = 'TxDOT Ferry Log'; };
  }, []);

  useEffect(() => {
    loadFerries();
    loadData();
  }, [loadData]);

  const loadFerries = async () => {
    try {
      const data = await ferryApi.getAll();
      setFerries(data);
    } catch (error) {
      console.error('Failed to load ferries:', error);
    }
  };

  const handleDeleteTrip = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this trip?')) {
      try {
        await tripApi.delete(id);
        loadData();
      } catch (error) {
        console.error('Failed to delete trip:', error);
        alert('Failed to delete trip');
      }
    }
  };

  const handleEditTrip = (trip: Trip) => {
    setEditingTrip(trip);
  };

  const handleSaveTrip = async (id: string, data: Partial<TripFormData>) => {
    try {
      await tripApi.update(id, data);
      loadData();
    } catch (error) {
      console.error('Failed to update trip:', error);
      throw error;
    }
  };

  const handleCloseEditModal = () => {
    setEditingTrip(null);
  };

  return (
    <div className="logs-page">
      <h2 ref={headingRef} tabIndex={-1} className="sr-only">Today's Trips</h2>

      {loading ? (
        <div className="loading" role="status" aria-live="polite">Loading...</div>
      ) : (
        <TripList trips={enrichedTrips} onDelete={handleDeleteTrip} onEdit={handleEditTrip} />
      )}

      {editingTrip && (
        <TripEditModal
          trip={editingTrip}
          onSave={handleSaveTrip}
          onClose={handleCloseEditModal}
        />
      )}
    </div>
  );
}

export default LogsPage;
