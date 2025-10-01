import React, { useRef } from 'react';
import '../css/DragDropUploader.css';

const DragDropUploader = ({
  label,
  files,
  setFiles,
  preview,
  setPreview,
  maxFiles = 20,
  minFiles = 0,
  accept = 'image/*',
}) => {
  const inputRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFiles = Array.from(e.dataTransfer.files).filter((file) =>
      accept.split(',').some((type) => file.type.match(type.replace('*', '.*')))
    );
    updateFiles(droppedFiles);
  };

  const updateFiles = (newFiles) => {
    if (newFiles.length === 0) return;
    const remainingSlots = maxFiles - files.length;
    const filesToAdd = newFiles.slice(0, remainingSlots);
    if (filesToAdd.length > 0) {
      const updatedFiles = [...files, ...filesToAdd];
      setFiles(updatedFiles);
      const newPreviews = filesToAdd.map((file) => URL.createObjectURL(file));
      const updatedPreviews = [...preview, ...newPreviews];
      setPreview(updatedPreviews);
      console.log('Updated files:', updatedFiles, 'Previews:', updatedPreviews); // Debug
    }
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files).filter((file) =>
      accept.split(',').some((type) => file.type.match(type.replace('*', '.*')))
    );
    updateFiles(selectedFiles);
  };

  const handleRemoveImage = (index) => {
    const newFiles = [...files];
    const newPreviews = [...preview];
    newFiles.splice(index, 1);
    const removedPreview = newPreviews.splice(index, 1)[0];
    setFiles(newFiles);
    setPreview(newPreviews);
    if (removedPreview) URL.revokeObjectURL(removedPreview);
    console.log('After removal - Files:', newFiles, 'Previews:', newPreviews); // Debug
  };

  // Ensure preview is an array
  const previewArray = Array.isArray(preview) ? preview : [];

  return (
    <div className="drag-drop-wrapper">
      <label>{label}</label>
      <div
        className="drop-zone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => inputRef.current.click()}
      >
        <p>📂 Drag & Drop or Click to Upload</p>
        <input
          type="file"
          accept={accept}
          multiple
          ref={inputRef}
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
      </div>
      <p className="image-count">
        {files.length}/{maxFiles} images uploaded
        {files.length < minFiles && ` (Minimum ${minFiles} required)`}
      </p>
      {files.length < minFiles && (
        <p className="error">Please upload at least {minFiles} images.</p>
      )}
      <div className="image-preview">
        {previewArray.length > 0 ? (
          previewArray.map((img, i) => (
            <div className="image-container" key={`${img}-${i}`}>
              <img src={img} alt={`preview-${i}`} />
              <button
                className="remove-image-btn"
                onClick={() => handleRemoveImage(i)}
              >
                ❌
              </button>
            </div>
          ))
        ) : (
          <p>No images uploaded yet.</p>
        )}
      </div>
    </div>
  );
};

export default DragDropUploader;