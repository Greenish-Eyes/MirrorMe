import React, { useEffect, useState } from "react";
import AvatarCanvas from "../components/AvatarCanvas.jsx";
import { Button, Icon, SectionHeading } from "../components/Ui.jsx";

const measurementFields = [
  { key: "height", label: "Height" },
  { key: "chest", label: "Chest" },
  { key: "waist", label: "Waist" },
  { key: "hips", label: "Hips" },
  { key: "shoulders", label: "Shoulders" },
  { key: "inseam", label: "Inseam" },
];

const photoSlots = [
  { key: "front", label: "Front body", required: true },
  { key: "side", label: "Side body", required: true },
  { key: "back", label: "Back body", required: false },
  { key: "face-front", label: "Front face", required: true },
  { key: "face-left", label: "Left face", required: true },
  { key: "face-right", label: "Right face", required: true },
];

function convert(value, from, to) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return "";
  return (from === "cm" && to === "in"
    ? numeric / 2.54
    : from === "in" && to === "cm"
      ? numeric * 2.54
      : numeric
  ).toFixed(1).replace(/\.0$/, "");
}

function toCentimeters(value, unit) {
  return unit === "in" ? convert(value, "in", "cm") : value;
}

function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the selected photo."));
    reader.readAsDataURL(file);
  });
}

export default function MyProfile({ profiles, activeProfile, onSelect, onCreate, onUpdate, onRemove }) {
  const [newName, setNewName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [unit, setUnit] = useState(activeProfile.unit || "cm");
  const [height, setHeight] = useState(activeProfile.height || "");
  const [size, setSize] = useState(activeProfile.size || "M");
  const [measurements, setMeasurements] = useState(activeProfile.measurements || {});
  const [photoError, setPhotoError] = useState("");

  useEffect(() => {
    setUnit(activeProfile.unit || "cm");
    setHeight(activeProfile.height || "");
    setSize(activeProfile.size || "M");
    setMeasurements(activeProfile.measurements || {});
  }, [activeProfile.id, activeProfile.unit, activeProfile.height, activeProfile.size, activeProfile.measurements]);

  function createProfile(event) {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    onCreate(name);
    setNewName("");
    setIsCreating(false);
  }

  function changeUnit(nextUnit) {
    if (nextUnit === unit) return;
    setHeight(convert(height, unit, nextUnit));
    setMeasurements((current) => Object.fromEntries(
      Object.entries(current).map(([key, value]) => [key, convert(value, unit, nextUnit)])
    ));
    setUnit(nextUnit);
  }

  function saveMeasurements() {
    onUpdate(activeProfile.id, {
      height,
      size,
      unit,
      measurements,
    });
    setEditing(false);
  }

  async function uploadPhoto(key, file) {
    setPhotoError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError("Each photo must be 5 MB or smaller.");
      return;
    }
    try {
      const url = await readPhoto(file);
      onUpdate(activeProfile.id, {
        photos: {
          ...(activeProfile.photos || {}),
          [key]: { url, name: file.name },
        },
      });
    } catch (error) {
      setPhotoError(error.message);
    }
  }

  function removePhoto(key) {
    const photos = { ...(activeProfile.photos || {}) };
    delete photos[key];
    onUpdate(activeProfile.id, { photos });
  }

  const avatarMeasurements = {
    height: toCentimeters(height, unit),
    ...Object.fromEntries(
      Object.entries(measurements || {}).map(([key, value]) => [
        key,
        toCentimeters(value, unit),
      ])
    ),
  };

  return <div className="page-content profile-page">
    <section className="profile-hero panel">
      <div className="avatar-stage">
        <AvatarCanvas measurements={avatarMeasurements} />
      </div>
      <div className="profile-hero-copy">
        <span className="section-kicker">YOUR DIGITAL FITTING DOUBLE</span>
        <h2>Meet {activeProfile.name}.</h2>
        <p>Your digital avatar is shaped by the measurements you enter. Drag the model to inspect it from every angle.</p>
        <Button variant="primary" onClick={() => setEditing((current) => !current)}>
          <Icon name="profile" size={17} /> {editing ? "Close profile editor" : "Edit measurements"}
        </Button>
      </div>
      <div className="profile-fit-summary">
        <span>ACTIVE PROFILE</span>
        <strong>{height ? `${height} ${unit}` : "Set your height"}</strong><small>Height</small>
        <strong>{size || "Choose a size"}</strong><small>Usual size</small>
      </div>
    </section>

    {editing && <section className="panel profile-editor">
      <SectionHeading title="Personal measurements" subtitle="Choose your preferred unit, then enter the measurements you know." />
      <div className="unit-switch" role="group" aria-label="Measurement unit">
        <button className={unit === "cm" ? "selected" : ""} onClick={() => changeUnit("cm")}>Centimeters</button>
        <button className={unit === "in" ? "selected" : ""} onClick={() => changeUnit("in")}>Inches</button>
      </div>
      <div className="measurement-grid">
        {measurementFields.map(({ key, label }) => <label key={key}>
          {label}
          <span className="measurement-input">
            <input
              type="number"
              min="0"
              step="0.1"
              value={key === "height" ? height : measurements[key] || ""}
              onChange={(event) => key === "height"
                ? setHeight(event.target.value)
                : setMeasurements((current) => ({ ...current, [key]: event.target.value }))}
              placeholder={key === "height" ? "168" : "0"}
            />
            <span>{unit}</span>
          </span>
        </label>)}
      </div>
      <label className="settings-field">Usual clothing size
        <select value={size} onChange={(event) => setSize(event.target.value)}>
          {["XS", "S", "M", "L", "XL", "XXL"].map((option) => <option key={option}>{option}</option>)}
        </select>
      </label>
      <Button variant="primary" onClick={saveMeasurements}>Save measurements</Button>
    </section>}

    <section className="panel page-panel">
      <SectionHeading title="Avatar photographs" subtitle="Upload body views and face angles. Replacing a photo updates the current profile." />
      {photoError && <p className="photo-error" role="alert">{photoError}</p>}
      <div className="photo-upload-grid">
        {photoSlots.map((slot) => {
          const photo = activeProfile.photos?.[slot.key];
          return <article className="photo-upload-card" key={slot.key}>
            <div className="photo-preview">
              {photo
                ? <img src={photo.url} alt={`${slot.label} upload`} />
                : <span><Icon name="camera" size={25} /><small>{slot.required ? "Required" : "Optional"}</small></span>}
            </div>
            <strong>{slot.label}</strong>
            <div className="photo-actions">
              <label className="photo-upload-button">
                <Icon name="upload" size={14} /> {photo ? "Replace" : "Upload"}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => uploadPhoto(slot.key, event.target.files?.[0])} />
              </label>
              {photo && <button className="icon-button" aria-label={`Delete ${slot.label} photo`} onClick={() => removePhoto(slot.key)}>
                <Icon name="trash" size={14} />
              </button>}
            </div>
          </article>;
        })}
      </div>
    </section>

    <section className="panel page-panel">
      <SectionHeading title="Your people" subtitle="Create another digital profile for someone in your style studio." action={<Button onClick={() => setIsCreating((current) => !current)}><Icon name="plus" size={16} /> Add profile</Button>} />
      {isCreating && <form className="inline-create-form" onSubmit={createProfile}>
        <label>Profile name<input value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="e.g. Jordan" autoFocus /></label>
        <Button variant="primary" type="submit">Create profile</Button>
      </form>}
      <div className="profile-grid">{profiles.map((profile) => <article className={`profile-card ${activeProfile.id === profile.id ? "profile-card-active" : ""}`} key={profile.id}>
        <button className="profile-select" onClick={() => onSelect(profile.id)}>
          <span className="profile-card-avatar">{profile.name.charAt(0).toUpperCase()}</span>
          <span><strong>{profile.name}</strong><small>{activeProfile.id === profile.id ? "Active digital profile" : "Personal style profile"}</small></span>
        </button>
        <div className="profile-card-actions">
          {activeProfile.id !== profile.id && <button className="icon-button" aria-label={`Remove ${profile.name}`} onClick={() => onRemove(profile.id)}><Icon name="trash" size={15} /></button>}
          {activeProfile.id === profile.id && <span className="active-indicator"><Icon name="check" size={15} /> Active</span>}
        </div>
      </article>)}</div>
    </section>
  </div>;
}
