import React from 'react';
import { TripSummary } from '../types';
import './Summary.css';

interface SummaryProps {
  summary: TripSummary | null;
}

const Summary: React.FC<SummaryProps> = ({ summary }) => {
  if (!summary || summary.totalTrips === 0) {
    return (
      <div className="summary">
        <h2>Summary</h2>
        <p className="no-data">No data to display.</p>
      </div>
    );
  }

  return (
    <div className="summary">
      <h2>Summary Statistics</h2>
      <div className="summary-grid">
        <div className="summary-card" role="figure" aria-label={`Total Trips: ${summary.totalTrips}`}>
          <div className="summary-value" aria-hidden="true">{summary.totalTrips}</div>
          <div className="summary-label" aria-hidden="true">Total Trips</div>
        </div>

        <div className="summary-card" role="figure" aria-label={`Total Cars: ${summary.totalCars.toLocaleString()}`}>
          <div className="summary-value" aria-hidden="true">{summary.totalCars.toLocaleString()}</div>
          <div className="summary-label" aria-hidden="true">Total Cars</div>
        </div>

        <div className="summary-card" role="figure" aria-label={`Total Trucks: ${summary.totalTrucks.toLocaleString()}`}>
          <div className="summary-value" aria-hidden="true">{summary.totalTrucks.toLocaleString()}</div>
          <div className="summary-label" aria-hidden="true">Total Trucks</div>
        </div>

        <div className="summary-card" role="figure" aria-label={`Total RVs: ${summary.totalRVs.toLocaleString()}`}>
          <div className="summary-value" aria-hidden="true">{summary.totalRVs.toLocaleString()}</div>
          <div className="summary-label" aria-hidden="true">Total RVs</div>
        </div>

        <div className="summary-card" role="figure" aria-label={`Vehicles Left Ferry: ${summary.totalVehicles.toLocaleString()}`}>
          <div className="summary-value" aria-hidden="true">{summary.totalVehicles.toLocaleString()}</div>
          <div className="summary-label" aria-hidden="true">Vehicles Left Ferry</div>
        </div>

        <div className="summary-card" role="figure" aria-label={`People Walking: ${summary.totalPeopleWalking.toLocaleString()}`}>
          <div className="summary-value" aria-hidden="true">{summary.totalPeopleWalking.toLocaleString()}</div>
          <div className="summary-label" aria-hidden="true">People Walking</div>
        </div>

        <div className="summary-card" role="figure" aria-label={`People in Vehicles: ${summary.totalPeopleInVehicles.toLocaleString()}`}>
          <div className="summary-value" aria-hidden="true">{summary.totalPeopleInVehicles.toLocaleString()}</div>
          <div className="summary-label" aria-hidden="true">People in Vehicles</div>
        </div>

        <div className="summary-card highlight" role="figure" aria-label={`Total People: ${summary.totalPeople.toLocaleString()}`}>
          <div className="summary-value" aria-hidden="true">{summary.totalPeople.toLocaleString()}</div>
          <div className="summary-label" aria-hidden="true">Total People</div>
        </div>
      </div>
    </div>
  );
};

export default Summary;
