import React, { useEffect, useState } from "react";
import { Button, Icon, SectionHeading } from "../components/Ui.jsx";

export default function MyProfile({ profiles, activeProfile, onSelect, onCreate, onUpdate, onRemove }) {
  const [newName, setNewName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [height, setHeight] = useState(activeProfile.height || "");
  const [size, setSize] = useState(activeProfile.size || "M");

  useEffect(() => {
    setHeight(activeProfile.height || "");
    setSize(activeProfile.size || "M");
  }, [activeProfile.id, activeProfile.height, activeProfile.size]);

  function createProfile(event) {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    onCreate(name);
    setNewName("");
    setIsCreating(false);
  }

  function saveMeasurements() {
    onUpdate(activeProfile.id, { height, size });
    setEditing(false);
  }

  return <div className="page-content profile-page">
    <section className="profile-hero panel">
      <div className="digital-human" aria-hidden="true"><span className="human-hair" /><span className="human-head" /><span className="human-body" /><span className="human-leg" /></div>
      <div className="profile-hero-copy"><span className="section-kicker">YOUR DIGITAL FITTING DOUBLE</span><h2>Meet {activeProfile.name}.</h2><p>Your profile helps MirrorMe make try-ons feel more personal. Your body details stay private and can be changed any time.</p><Button variant="primary" onClick={() => setEditing((current) => !current)}><Icon name="profile" size={17} /> {editing ? "Close profile editor" : "Edit profile"}</Button></div>
      <div className="profile-fit-summary"><span>ACTIVE PROFILE</span><strong>{activeProfile.height || "Set your height"}</strong><small>Height</small><strong>{activeProfile.size || "Choose a size"}</strong><small>Usual size</small></div>
    </section>
    {editing && <section className="panel profile-editor"><SectionHeading title="Profile details" subtitle="Use the measurements you normally shop with." />
      <div className="form-row"><label>Height<select value={height} onChange={(event) => setHeight(event.target.value)}><option value="">Select height</option><option>5′ 0″ – 5′ 3″</option><option>5′ 4″ – 5′ 7″</option><option>5′ 8″ – 5′ 11″</option><option>6′ 0″ and above</option></select></label><label>Usual size<select value={size} onChange={(event) => setSize(event.target.value)}>{["XS", "S", "M", "L", "XL", "XXL"].map((option) => <option key={option}>{option}</option>)}</select></label></div>
      <Button variant="primary" onClick={saveMeasurements}>Save profile details</Button>
    </section>}
    <section className="panel page-panel"><SectionHeading title="Your people" subtitle="Create another digital profile for someone in your style studio." action={<Button onClick={() => setIsCreating((current) => !current)}><Icon name="plus" size={16} /> Add profile</Button>} />
      {isCreating && <form className="inline-create-form" onSubmit={createProfile}><label>Profile name<input value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="e.g. Jordan" autoFocus /></label><Button variant="primary" type="submit">Create profile</Button></form>}
      <div className="profile-grid">{profiles.map((profile) => <article className={`profile-card ${activeProfile.id === profile.id ? "profile-card-active" : ""}`} key={profile.id}>
        <button className="profile-select" onClick={() => onSelect(profile.id)}><span className="profile-card-avatar">{profile.name.charAt(0).toUpperCase()}</span><span><strong>{profile.name}</strong><small>{activeProfile.id === profile.id ? "Active digital profile" : "Personal style profile"}</small></span></button>
        <div className="profile-card-actions">{activeProfile.id !== profile.id && <button className="icon-button" aria-label={`Remove ${profile.name}`} onClick={() => onRemove(profile.id)}><Icon name="trash" size={15} /></button>}{activeProfile.id === profile.id && <span className="active-indicator"><Icon name="check" size={15} /> Active</span>}</div>
      </article>)}</div>
    </section>
  </div>;
}
