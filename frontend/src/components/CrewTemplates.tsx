import React, { useState, useEffect, useRef } from 'react';
import { CrewTemplate, CrewTemplateMember } from '../types';
import { systemUserApi, crewTemplateApi, crewTemplateMemberApi } from '../api';
import CrewTemplateForm from './CrewTemplateForm';
import './CrewTemplates.css';

const CrewTemplates: React.FC = () => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [templates, setTemplates] = useState<CrewTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [captainId, setCaptainId] = useState('');
  const [captainName, setCaptainName] = useState('');

  // Expanded template details
  const [expandedTemplateId, setExpandedTemplateId] = useState<string | null>(null);
  const [templateMembers, setTemplateMembers] = useState<Record<string, CrewTemplateMember[]>>({});
  const [loadingMembers, setLoadingMembers] = useState<Record<string, boolean>>({});

  // Create / Edit mode
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<CrewTemplate | null>(null);
  const [editingMembers, setEditingMembers] = useState<CrewTemplateMember[]>([]);

  // Delete confirmation
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Crew Templates — TxDOT Ferry Log';
    headingRef.current?.focus();
    return () => { document.title = 'TxDOT Ferry Log'; };
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, []);

  const loadCurrentUser = async () => {
    try {
      const user = await systemUserApi.getCurrentUser();
      setCaptainId(user.id);
      setCaptainName(user.name);
      await loadTemplates(user.id);
    } catch (err) {
      setError('Failed to load user data. Please refresh.');
      console.error(err);
    }
  };

  const loadTemplates = async (userId?: string) => {
    const id = userId || captainId;
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await crewTemplateApi.getByCurrentUser(id);
      setTemplates(data);
    } catch (err) {
      setError('Failed to load crew templates.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleExpand = async (templateId: string) => {
    if (expandedTemplateId === templateId) {
      setExpandedTemplateId(null);
      return;
    }
    setExpandedTemplateId(templateId);
    if (!templateMembers[templateId]) {
      setLoadingMembers(prev => ({ ...prev, [templateId]: true }));
      try {
        const members = await crewTemplateMemberApi.getByTemplate(templateId);
        setTemplateMembers(prev => ({ ...prev, [templateId]: members }));
      } catch (err) {
        console.error(`Failed to load members for template ${templateId}:`, err);
      } finally {
        setLoadingMembers(prev => ({ ...prev, [templateId]: false }));
      }
    }
  };

  const handleCreate = () => {
    setEditingTemplate(null);
    setEditingMembers([]);
    setShowForm(true);
  };

  const handleEdit = async (template: CrewTemplate) => {
    setEditingTemplate(template);
    try {
      const members = await crewTemplateMemberApi.getByTemplate(template.id);
      setEditingMembers(members);
    } catch (err) {
      console.error('Failed to load template members for editing:', err);
      setEditingMembers([]);
    }
    setShowForm(true);
  };

  const handleDelete = async (templateId: string) => {
    try {
      // Delete all members first
      const members = templateMembers[templateId] || await crewTemplateMemberApi.getByTemplate(templateId);
      for (const member of members) {
        await crewTemplateMemberApi.delete(member.id);
      }
      // Then delete the template
      await crewTemplateApi.delete(templateId);
      setDeletingId(null);
      setExpandedTemplateId(null);
      setTemplateMembers(prev => {
        const next = { ...prev };
        delete next[templateId];
        return next;
      });
      await loadTemplates();
    } catch (err) {
      setError('Failed to delete crew template.');
      console.error(err);
    }
  };

  const handleFormSaved = () => {
    setShowForm(false);
    setEditingTemplate(null);
    setEditingMembers([]);
    setTemplateMembers({});
    setExpandedTemplateId(null);
    loadTemplates();
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditingTemplate(null);
    setEditingMembers([]);
  };

  if (showForm) {
    return (
      <CrewTemplateForm
        captainId={captainId}
        captainName={captainName}
        existingTemplate={editingTemplate}
        existingMembers={editingMembers}
        onSaved={handleFormSaved}
        onCancel={handleFormCancel}
      />
    );
  }

  return (
    <div className="crew-templates">
      <div className="crew-templates-header">
        <h2 ref={headingRef} tabIndex={-1}>Crew Templates</h2>
        <button className="create-btn" onClick={handleCreate} disabled={!captainId}>
          + New Template
        </button>
      </div>

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p className="loading-text" role="status" aria-live="polite">Loading crew templates…</p>
      ) : templates.length === 0 ? (
        <p className="no-data">No crew templates yet. Create one to get started.</p>
      ) : (
        <div className="table-container">
          <table aria-label="Crew templates">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Description</th>
                <th scope="col">Created</th>
                <th scope="col">Members</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {templates.map(template => (
                <React.Fragment key={template.id}>
                  <tr className="template-row">
                    <td className="template-name">{template.name}</td>
                    <td>{template.description || '—'}</td>
                    <td>
                      {template.createdAt
                        ? template.createdAt.toLocaleDateString('en-US')
                        : '—'}
                    </td>
                    <td>
                      <button
                        className="expand-btn"
                        onClick={() => handleToggleExpand(template.id)}
                        aria-expanded={expandedTemplateId === template.id}
                        aria-controls={`template-members-${template.id}`}
                        aria-label={`${expandedTemplateId === template.id ? 'Hide' : 'View'} members for ${template.name}`}
                      >
                        {expandedTemplateId === template.id ? 'Hide' : 'View'}
                      </button>
                    </td>
                    <td className="action-cell">
                      <button
                        className="edit-btn"
                        onClick={() => handleEdit(template)}
                        aria-label={`Edit crew template: ${template.name}`}
                      >
                        Edit
                      </button>
                      {deletingId === template.id ? (
                        <span className="delete-confirm">
                          Delete?{' '}
                          <button
                            className="confirm-yes"
                            onClick={() => handleDelete(template.id)}
                            aria-label={`Confirm delete crew template: ${template.name}`}
                          >
                            Yes
                          </button>
                          <button
                            className="confirm-no"
                            onClick={() => setDeletingId(null)}
                            aria-label={`Cancel delete crew template: ${template.name}`}
                          >
                            No
                          </button>
                        </span>
                      ) : (
                        <button
                          className="delete-btn"
                          onClick={() => setDeletingId(template.id)}
                          aria-label={`Delete crew template: ${template.name}`}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>

                  {expandedTemplateId === template.id && (
                    <tr id={`template-members-${template.id}`} className="members-row">
                      <td colSpan={5}>
                        {loadingMembers[template.id] ? (
                          <p className="loading-text" role="status" aria-live="polite">Loading members…</p>
                        ) : (templateMembers[template.id] ?? []).length === 0 ? (
                          <p className="no-data">No members assigned.</p>
                        ) : (
                          <div role="region" aria-label={`Members of ${template.name}`}>
                            <dl className="staff-list">
                              {(templateMembers[template.id] ?? []).map(m => (
                                <div key={m.id} className="staff-item">
                                  <dt>Name</dt><dd>{m.personName || m.personId}</dd>
                                  <dt>Job Title</dt><dd>{m.personJobTitle || '—'}</dd>
                                  <dt>Role</dt><dd>{m.role}</dd>
                                  <dt>Notes</dt><dd>{m.notes || '—'}</dd>
                                </div>
                              ))}
                            </dl>
                          </div>
                        )}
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

export default CrewTemplates;
