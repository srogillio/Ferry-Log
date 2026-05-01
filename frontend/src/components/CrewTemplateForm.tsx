import React, { useState, useEffect } from 'react';
import {
  ShiftLocation,
  ShiftRole,
  CrewTemplate,
  CrewTemplateMember,
} from '../types';
import { systemUserApi, crewTemplateApi, crewTemplateMemberApi } from '../api';
import './CrewTemplateForm.css';

interface CrewTemplateFormProps {
  captainId: string;
  captainName: string;
  existingTemplate: CrewTemplate | null;
  existingMembers: CrewTemplateMember[];
  onSaved: () => void;
  onCancel: () => void;
}

interface MemberAssignment {
  id?: string; // present if already saved to Dataverse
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

const CrewTemplateForm: React.FC<CrewTemplateFormProps> = ({
  captainId,
  captainName,
  existingTemplate,
  existingMembers,
  onSaved,
  onCancel,
}) => {
  const isEditing = !!existingTemplate;

  const [name, setName] = useState(existingTemplate?.name || '');
  const [description, setDescription] = useState(existingTemplate?.description || '');
  const [location, setLocation] = useState<ShiftLocation>('GALVESTON');

  const [eligibleEmployees, setEligibleEmployees] = useState<
    { id: string; name: string; jobTitle: string }[]
  >([]);
  const [assignments, setAssignments] = useState<MemberAssignment[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sectionErrors, setSectionErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadEligibleEmployees(location);
  }, [location]);

  // Seed existing members when editing
  useEffect(() => {
    if (existingMembers.length > 0) {
      setAssignments(
        existingMembers.map(m => ({
          id: m.id,
          personId: m.personId,
          personName: m.personName || 'Unknown',
          personJobTitle: m.personJobTitle || '',
          role: m.role,
          notes: m.notes || '',
        }))
      );
    }
  }, [existingMembers]);

  const loadEligibleEmployees = async (loc: ShiftLocation) => {
    setLoadingEmployees(true);
    try {
      const employees = await systemUserApi.getByLocation(loc);
      setEligibleEmployees(employees);
    } catch (err) {
      setError('Failed to load employees.');
      console.error(err);
    } finally {
      setLoadingEmployees(false);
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
        [sectionKey]: 'This employee is already in the template.',
      }));
      return;
    }

    const employee = eligibleEmployees.find(e => e.id === personId);
    if (!employee) return;

    setAssignments(prev => [
      ...prev,
      {
        personId,
        personName: employee.name,
        personJobTitle: employee.jobTitle,
        role,
        notes,
      },
    ]);
  };

  const handleRemoveAssignment = (personId: string) => {
    setAssignments(prev => prev.filter(a => a.personId !== personId));
  };

  const getFilteredEmployees = (section: RoleSection) => {
    return eligibleEmployees.filter(e => {
      if (assignments.some(a => a.personId === e.id)) return false;
      if (section.jobTitleFilter) {
        return e.jobTitle.toLowerCase().includes(section.jobTitleFilter.toLowerCase());
      }
      return true;
    });
  };

  const getRoleAssignments = (role: ShiftRole) => {
    return assignments.filter(a => a.role === role);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter a template name.');
      return;
    }
    if (assignments.length === 0) {
      setError('Please assign at least one crew member.');
      return;
    }

    setLoading(true);
    try {
      let templateId: string;

      if (isEditing && existingTemplate) {
        // Update header
        await crewTemplateApi.update(existingTemplate.id, {
          name: name.trim(),
          description: description.trim(),
        });
        templateId = existingTemplate.id;

        // Delete removed members
        for (const existing of existingMembers) {
          if (!assignments.some(a => a.id === existing.id)) {
            await crewTemplateMemberApi.delete(existing.id);
          }
        }

        // Create new members (those without an id)
        for (const a of assignments) {
          if (!a.id) {
            await crewTemplateMemberApi.create({
              crewTemplateId: templateId,
              personId: a.personId,
              role: a.role,
              notes: a.notes,
            });
          }
        }
      } else {
        // Create new template
        const created = await crewTemplateApi.create({
          name: name.trim(),
          description: description.trim(),
          captainId,
        });
        templateId = created.id;

        // Create all members
        for (const a of assignments) {
          await crewTemplateMemberApi.create({
            crewTemplateId: templateId,
            personId: a.personId,
            role: a.role,
            notes: a.notes,
          });
        }
      }

      onSaved();
    } catch (err) {
      setError('Failed to save crew template. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const RoleSectionComponent: React.FC<{ section: RoleSection }> = ({ section }) => {
    const [pendingPersonId, setPendingPersonId] = React.useState('');
    const [pendingNotes, setPendingNotes] = React.useState('');

    const sectionKey = section.role;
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
              {' '}— Must have &quot;{section.jobTitleFilter}&quot; in job title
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
                <label htmlFor={`tpl-${sectionKey}-person`}>Employee</label>
                <select
                  id={`tpl-${sectionKey}-person`}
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
                      {e.name} — {e.jobTitle}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group assignment-notes-group">
                <label htmlFor={`tpl-${sectionKey}-notes`}>Notes (optional)</label>
                <input
                  id={`tpl-${sectionKey}-notes`}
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

  return (
    <div className="crew-template-form">
      <h2>{isEditing ? 'Edit Crew Template' : 'Create Crew Template'}</h2>
      <p className="captain-info">Captain: <strong>{captainName}</strong></p>

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        {/* Template Details */}
        <div className="template-section">
          <h3 className="section-title">Template Details</h3>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="templateName">Template Name *</label>
              <input
                id="templateName"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g., A-Team, Morning Crew"
                required
                maxLength={100}
              />
            </div>
            <div className="form-group">
              <label htmlFor="templateDescription">Description</label>
              <input
                id="templateDescription"
                type="text"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Optional description…"
              />
            </div>
          </div>
        </div>

        {/* Location selector for employee list */}
        <div className="template-section">
          <h3 className="section-title">Crew Members</h3>
          <div className="form-group" style={{ maxWidth: '300px' }}>
            <label htmlFor="tplLocation">Employee Location</label>
            <select
              id="tplLocation"
              value={location}
              onChange={e => setLocation(e.target.value as ShiftLocation)}
            >
              <option value="GALVESTON">Galveston</option>
              <option value="PORT ARANSAS">Port Aransas</option>
            </select>
          </div>
          <p className="section-hint">
            Showing employees located in{' '}
            <strong>{location === 'GALVESTON' ? 'Galveston' : 'Port Aransas'}</strong>.
          </p>

          {ROLE_SECTIONS.map(section => (
            <RoleSectionComponent key={section.role} section={section} />
          ))}
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="submit-btn"
            disabled={loading || !name.trim() || assignments.length === 0}
          >
            {loading ? 'Saving…' : isEditing ? 'Update Template' : 'Save Template'}
          </button>
          <button
            type="button"
            className="cancel-btn"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default CrewTemplateForm;
