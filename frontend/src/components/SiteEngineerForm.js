import React, { useState, useEffect } from 'react';
import DragDropUploader from './DragDropUploader';
import '../css/SiteEngineerForm.css';

const SiteEngineerForm = () => {
  const [formData, setFormData] = useState({
    sitePics: [],
    layoutFile: null,
    progressPics: [],
    deliveryChallan: null,
    completionPics: [],
    wcc: null,
    workStatus: '',
    dailyWork: '',
  });
  const [preview, setPreview] = useState({
    sitePics: [],
    progressPics: [],
    completionPics: [],
  });
  const [projectId, setProjectId] = useState('');
  const [submittedSections, setSubmittedSections] = useState({
    sitePics: false,
    layoutFile: false,
    progressPics: false,
    deliveryChallan: false,
    completionPics: false,
    wcc: false,
    workStatus: false,
    dailyWork: false,
  });

  // Base URL for API calls
  const API_BASE_URL = 'https://backapi.pragyavani.com/project_execution';

  // Fetch form state on mount
  useEffect(() => {
    const fetchFormState = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/get-form-state`, {
          headers: {
            'user-email': localStorage.getItem('userEmail') || 'unknown@pragyavani.com',
          },
        });
        const result = await response.json();
        if (response.ok && result.projectId && result.formState) {
          console.log('Restoring form state:', result);
          setProjectId(result.projectId);
          setFormData({
            ...formData,
            ...result.formState.formData,
            // Files will need to be re-uploaded, so keep them null or empty
            sitePics: [],
            layoutFile: null,
            progressPics: [],
            deliveryChallan: null,
            completionPics: [],
            wcc: null,
          });
          setPreview(result.formState.preview);
          setSubmittedSections(result.formState.submittedSections);
          alert('Previous form state restored. Please re-upload any files as needed.');
        } else {
          // No saved state, fetch new projectId
          fetchLatestProjectId();
        }
      } catch (error) {
        console.error('Error fetching form state:', error);
        fetchLatestProjectId();
      }
    };

    const fetchLatestProjectId = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/get-latest-project-id`);
        const result = await response.json();
        if (response.ok) {
          const latestId = result.projectId || 'PROJECT123';
          const idNumber = parseInt(latestId.replace('PROJECT', '')) || 123;
          const newId = `PROJECT${idNumber + 1}`;
          setProjectId(newId);
          console.log('Generated new projectId:', newId);
        } else {
          throw new Error(result.message || 'Failed to fetch latest project ID');
        }
      } catch (error) {
        console.error('Error fetching latest project ID:', error);
        setProjectId('PROJECT124'); // Fallback
      }
    };

    fetchFormState();
  }, []);

  // Save form state to backend
  const saveFormState = async () => {
    if (!projectId) return;
    try {
      const formState = {
        formData: {
          ...formData,
          // Do not save File objects, only their metadata if needed
          sitePics: formData.sitePics.length > 0 ? formData.sitePics.map(() => ({})) : [],
          layoutFile: formData.layoutFile ? {} : null,
          progressPics: formData.progressPics.length > 0 ? formData.progressPics.map(() => ({})) : [],
          deliveryChallan: formData.deliveryChallan ? {} : null,
          completionPics: formData.completionPics.length > 0 ? formData.completionPics.map(() => ({})) : [],
          wcc: formData.wcc ? {} : null,
        },
        preview,
        submittedSections,
      };
      const response = await fetch(`${API_BASE_URL}/save-form-state`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'user-email': localStorage.getItem('userEmail') || 'unknown@pragyavani.com',
        },
        body: JSON.stringify({ projectId, formState }),
      });
      const result = await response.json();
      if (response.ok) {
        console.log('Form state saved successfully');
      } else {
        throw new Error(result.message || 'Failed to save form state');
      }
    } catch (error) {
      console.error('Error saving form state:', error);
    }
  };

  // Save form state before logout (assuming a logout handler)
  useEffect(() => {
    const handleBeforeUnload = () => {
      saveFormState();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [formData, preview, submittedSections, projectId]);

  // Handle single file input changes
  const handleFileChange = (e, field) => {
    const file = e.target.files[0];
    if (file) {
      setFormData((prev) => ({ ...prev, [field]: file }));
      console.log(`Updated ${field}:`, file.name);
      saveFormState();
    }
  };

  // Submit individual section
  const handleSectionSubmit = async (section, data) => {
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('projectId', projectId);

      // Map section name to backend field name and endpoint suffix
      const fieldMap = {
        'Site Pics': { field: 'sitePics', endpoint: 'site-pics' },
        'Layout File': { field: 'layoutFile', endpoint: 'layout' },
        'Progress Pics': { field: 'progressPics', endpoint: 'progress-pics' },
        'Delivery Challan': { field: 'deliveryChallan', endpoint: 'delivery-challan' },
        'Completion Pics': { field: 'completionPics', endpoint: 'completion-pics' },
        'WCC': { field: 'wcc', endpoint: 'wcc' },
        'Work Status': { field: 'workStatus', endpoint: 'work-status' },
        'Daily Work': { field: 'dailyWork', endpoint: 'daily-work' },
      };

      const mapping = fieldMap[section];
      if (!mapping) {
        throw new Error(`Unknown section: ${section}`);
      }

      console.log(`Submitting ${section} with field: ${mapping.field}`);

      // Append data with the correct field name
      if (Array.isArray(data)) {
        console.log(`Attaching ${data.length} files`);
        data.forEach((file) => {
          formDataToSend.append(mapping.field, file);
        });
      } else if (data instanceof File) {
        console.log(`Attaching single file: ${data.name}`);
        formDataToSend.append(mapping.field, data);
      } else {
        console.log(`Attaching non-file data: ${data}`);
        formDataToSend.append(mapping.field, data.toString());
      }

      const endpoint = `${API_BASE_URL}/submit-${mapping.endpoint}`;
      console.log('Submitting to:', endpoint);
      console.log('FormData entries:');
      for (let [key, value] of formDataToSend.entries()) {
        console.log(`  ${key}: ${value}`);
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        body: formDataToSend,
        headers: {
          'user-email': localStorage.getItem('userEmail') || 'unknown@pragyavani.com',
        },
      });

      const result = await response.json();
      if (response.ok) {
        alert(`${section} submitted successfully!`);
        // Mark section as submitted
        setSubmittedSections((prev) => ({
          ...prev,
          [mapping.field]: true,
        }));
        // Persist workStatus and dailyWork in formData
        if (section === 'Work Status') {
          setFormData((prev) => ({ ...prev, workStatus: data.toString() }));
        } else if (section === 'Daily Work') {
          setFormData((prev) => ({ ...prev, dailyWork: data.toString() }));
        }
        // Save form state after submission
        await saveFormState();
      } else {
        console.error('Server response:', result);
        throw new Error(result.message || 'Unknown server error');
      }
    } catch (error) {
      console.error(`Error submitting ${section}:`, error);
      alert(`Failed to submit ${section}: ${error.message}`);
    }
  };

  // Check if all requirements are met
  const isFormComplete = () => {
    return (
      formData.sitePics.length >= 5 &&
      formData.layoutFile !== null &&
      formData.progressPics.length >= 10 &&
      formData.deliveryChallan !== null &&
      formData.completionPics.length >= 10 &&
      formData.wcc !== null &&
      formData.workStatus !== '' &&
      Number(formData.workStatus) >= 0 &&
      Number(formData.workStatus) <= 100 &&
      formData.dailyWork.trim() !== ''
    );
  };

  // Close project
  const handleCloseProject = async () => {
    if (!isFormComplete()) {
      alert('Please complete all required fields before closing the project.');
      return;
    }

    if (!window.confirm('Are you sure you want to close this project?')) {
      return;
    }

    try {
      const endpoint = `${API_BASE_URL}/close-project`;
      console.log('Closing project at:', endpoint);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'user-email': localStorage.getItem('userEmail') || 'unknown@pragyavani.com',
        },
        body: JSON.stringify({ projectId }),
      });

      const result = await response.json();
      if (response.ok) {
        alert('Project closed successfully!');
        // Reset form state
        setFormData({
          sitePics: [],
          layoutFile: null,
          progressPics: [],
          deliveryChallan: null,
          completionPics: [],
          wcc: null,
          workStatus: '',
          dailyWork: '',
        });
        setPreview({
          sitePics: [],
          progressPics: [],
          completionPics: [],
        });
        setSubmittedSections({
          sitePics: false,
          layoutFile: false,
          progressPics: false,
          deliveryChallan: false,
          completionPics: false,
          wcc: false,
          workStatus: false,
          dailyWork: false,
        });
        setProjectId('');
        // Fetch new projectId
        const response = await fetch(`${API_BASE_URL}/get-latest-project-id`);
        const result = await response.json();
        if (response.ok) {
          const latestId = result.projectId || 'PROJECT123';
          const idNumber = parseInt(latestId.replace('PROJECT', '')) || 123;
          const newId = `PROJECT${idNumber + 1}`;
          setProjectId(newId);
        }
      } else {
        throw new Error(result.message || 'Unknown server error');
      }
    } catch (error) {
      console.error('Error closing project:', error);
      alert(`Failed to close project: ${error.message}`);
    }
  };

  return (
    <div className="form-container">
      <form>
        {/* Upload Site Pics */}
        {!submittedSections.sitePics && (
          <div className="form-section">
            <DragDropUploader
              label="1. Upload Site Pics Before Work (Min 5, Max 15)"
              files={formData.sitePics}
              setFiles={(files) => {
                setFormData((prev) => ({ ...prev, sitePics: files }));
                console.log('Set sitePics:', files.map((f) => f.name));
                saveFormState();
              }}
              preview={preview.sitePics}
              setPreview={(previews) => {
                setPreview((prev) => ({ ...prev, sitePics: previews }));
                console.log('Set sitePics preview:', previews);
                saveFormState();
              }}
              maxFiles={15}
              minFiles={5}
              accept="image/*"
            />
            <button
              type="button"
              onClick={() => handleSectionSubmit('Site Pics', formData.sitePics)}
              disabled={formData.sitePics.length < 5 || !projectId}
              className={formData.sitePics.length >= 5 && projectId ? 'enabled' : 'disabled'}
            >
              Submit Site Pics
            </button>
          </div>
        )}

        {/* Upload Signed & Stamped Layout */}
        {submittedSections.sitePics && !submittedSections.layoutFile && (
          <div className="form-section">
            <label>2. Upload Signed & Stamped Layout/Diagram/SLD</label>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => handleFileChange(e, 'layoutFile')}
            />
            {formData.layoutFile && <p>Selected: {formData.layoutFile.name}</p>}
            <button
              type="button"
              onClick={() => handleSectionSubmit('Layout File', formData.layoutFile)}
              disabled={!formData.layoutFile || !projectId}
              className={formData.layoutFile && projectId ? 'enabled' : 'disabled'}
            >
              Submit Layout
            </button>
          </div>
        )}

        {/* Upload Progress Pics */}
        {submittedSections.layoutFile && !submittedSections.progressPics && (
          <div className="form-section">
            <DragDropUploader
              label="3. Upload Daily Progress Work Pics (At least 10 pics daily)"
              files={formData.progressPics}
              setFiles={(files) => {
                setFormData((prev) => ({ ...prev, progressPics: files }));
                console.log('Set progressPics:', files.map((f) => f.name));
                saveFormState();
              }}
              preview={preview.progressPics}
              setPreview={(previews) => {
                setPreview((prev) => ({ ...prev, progressPics: previews }));
                console.log('Set progressPics preview:', previews);
                saveFormState();
              }}
              maxFiles={20}
              minFiles={10}
              accept="image/*"
            />
            <button
              type="button"
              onClick={() => handleSectionSubmit('Progress Pics', formData.progressPics)}
              disabled={formData.progressPics.length < 10 || !projectId}
              className={formData.progressPics.length >= 10 && projectId ? 'enabled' : 'disabled'}
            >
              Submit Progress Pics
            </button>
          </div>
        )}

        {/* Upload Delivery Challan */}
        {submittedSections.progressPics && !submittedSections.deliveryChallan && (
          <div className="form-section">
            <label>4. Upload Material Delivery Challan</label>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => handleFileChange(e, 'deliveryChallan')}
            />
            {formData.deliveryChallan && <p>Selected: {formData.deliveryChallan.name}</p>}
            <button
              type="button"
              onClick={() => handleSectionSubmit('Delivery Challan', formData.deliveryChallan)}
              disabled={!formData.deliveryChallan || !projectId}
              className={formData.deliveryChallan && projectId ? 'enabled' : 'disabled'}
            >
              Submit Delivery Challan
            </button>
          </div>
        )}

        {/* Upload Completion Pics */}
        {submittedSections.deliveryChallan && !submittedSections.completionPics && (
          <div className="form-section">
            <DragDropUploader
              label="5. Upload Pics Post Work Completion (10–20 pics)"
              files={formData.completionPics}
              setFiles={(files) => {
                setFormData((prev) => ({ ...prev, completionPics: files }));
                console.log('Set completionPics:', files.map((f) => f.name));
                saveFormState();
              }}
              preview={preview.completionPics}
              setPreview={(previews) => {
                setPreview((prev) => ({ ...prev, completionPics: previews }));
                console.log('Set completionPics preview:', previews);
                saveFormState();
              }}
              maxFiles={20}
              minFiles={10}
              accept="image/*"
            />
            <button
              type="button"
              onClick={() => handleSectionSubmit('Completion Pics', formData.completionPics)}
              disabled={formData.completionPics.length < 10 || !projectId}
              className={formData.completionPics.length >= 10 && projectId ? 'enabled' : 'disabled'}
            >
              Submit Completion Pics
            </button>
          </div>
        )}

        {/* Upload WCC */}
        {submittedSections.completionPics && !submittedSections.wcc && (
          <div className="form-section">
            <label>6. Upload Work Completion Certificate (WCC)</label>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => handleFileChange(e, 'wcc')}
            />
            {formData.wcc && <p>Selected: {formData.wcc.name}</p>}
            <button
              type="button"
              onClick={() => handleSectionSubmit('WCC', formData.wcc)}
              disabled={!formData.wcc || !projectId}
              className={formData.wcc && projectId ? 'enabled' : 'disabled'}
            >
              Submit WCC
            </button>
          </div>
        )}

        {/* Work Status */}
        {submittedSections.wcc && !submittedSections.workStatus && (
          <div className="form-section">
            <label>7. Work Status in Percentage</label>
            <input
              type="number"
              min="0"
              max="100"
              value={formData.workStatus}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, workStatus: e.target.value }));
                saveFormState();
              }}
            />
            <button
              type="button"
              onClick={() => handleSectionSubmit('Work Status', formData.workStatus)}
              disabled={
                formData.workStatus === '' ||
                Number(formData.workStatus) < 0 ||
                Number(formData.workStatus) > 100 ||
                !projectId
              }
              className={
                formData.workStatus !== '' &&
                Number(formData.workStatus) >= 0 &&
                Number(formData.workStatus) <= 100 &&
                projectId
                  ? 'enabled'
                  : 'disabled'
              }
            >
              Submit Work Status
            </button>
          </div>
        )}

        {/* Daily Work Status */}
        {submittedSections.workStatus && !submittedSections.dailyWork && (
          <div className="form-section">
            <label>8. Daily Work Status (point-wise)</label>
            <textarea
              placeholder="Mention today completed work details point wise"
              value={formData.dailyWork}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, dailyWork: e.target.value }));
                saveFormState();
              }}
            ></textarea>
            <button
              type="button"
              onClick={() => handleSectionSubmit('Daily Work', formData.dailyWork)}
              disabled={!formData.dailyWork.trim() || !projectId}
              className={formData.dailyWork.trim() && projectId ? 'enabled' : 'disabled'}
            >
              Submit Daily Work
            </button>
          </div>
        )}

        {/* Close Project */}
        {submittedSections.dailyWork && (
          <div className="form-section">
            <label>9. Close This Project</label>
            <button
            
              type="button"
              onClick={handleCloseProject}
              disabled={!isFormComplete() || !projectId}
              className={isFormComplete() && projectId ? 'enabled' : 'disabled'}
            >
              Submit and Close Project
            </button>
          </div>
        )}
      </form>
    </div>
  );
};

export default SiteEngineerForm;