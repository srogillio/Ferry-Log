import React from 'react';
import { Trip } from '../types';
import './TripList.css';

interface TripListProps {
  trips: Trip[];
  onDelete: (id: string) => void;
  onEdit: (trip: Trip) => void;
}

const TripList: React.FC<TripListProps> = ({ trips, onDelete, onEdit }) => {
  const formatTime = (date: Date) => {
    return date.toLocaleString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const todayTrips = trips.filter(trip => isToday(trip.departureTime));

  if (todayTrips.length === 0) {
    return (
      <div className="trip-list">
        <h2>Today's Trips</h2>
        <p className="no-data">No trips recorded today.</p>
      </div>
    );
  }

  return (
    <div className="trip-list">
      <h2>Today's Trips</h2>
      <div className="table-container">
        <table aria-label="Ferry trip log">
          <thead>
            <tr>
              <th scope="col">From</th>
              <th scope="col">Departure</th>
              <th scope="col">Arrival</th>
              <th scope="col">Cars</th>
              <th scope="col">Trucks</th>
              <th scope="col">RVs</th>
              <th scope="col">Total Vehicles Left</th>
              <th scope="col">Walking</th>
              <th scope="col">In Vehicles</th>
              <th scope="col">Total People</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {todayTrips.map(trip => (
              <tr key={trip.id}>
                <td>{trip.departureLocation || 'N/A'}</td>
                <td>{formatTime(trip.departureTime)}</td>
                <td>{formatTime(trip.arrivalTime)}</td>
                <td>{trip.numberOfCars}</td>
                <td>{trip.numberOfTrucks}</td>
                <td>{trip.numberOfRVs}</td>
                <td>{trip.totalVehiclesLeft}</td>
                <td>{trip.numberOfPeopleWalking}</td>
                <td>{trip.numberOfPeopleInVehicles}</td>
                <td>{trip.numberOfPeopleWalking + trip.numberOfPeopleInVehicles}</td>
                <td>
                  <div className="action-buttons">
                    <button
                      onClick={() => onEdit(trip)}
                      className="edit-button"
                      aria-label={`Edit trip from ${trip.departureLocation} at ${formatTime(trip.departureTime)}`}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => onDelete(trip.id)}
                      className="delete-button"
                      aria-label={`Delete trip from ${trip.departureLocation} at ${formatTime(trip.departureTime)}`}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TripList;
