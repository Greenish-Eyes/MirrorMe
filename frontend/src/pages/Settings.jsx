import React, { useState } from "react";
import { Button, Icon, SectionHeading } from "../components/Ui.jsx";

const preferenceOptions = [
  { title: "Private by default", detail: "Your photos, profiles, and outfits are only visible to you.", initial: true },
  { title: "Save my style preferences", detail: "Remember sizes and styling choices on this device.", initial: true },
  { title: "Style inspiration emails", detail: "Occasional edits and new ideas, never a crowded inbox.", initial: false },
];

export default function Settings({ profiles, activeProfileId, onAddProfile, onRemoveProfile, onNotify }) {
  const [preferences, setPreferences] = useState(preferenceOptions.map((option) => option.initial));
  const [invite, setInvite] = useState("");
  const [email, setEmail] = useState("sofia@example.com");
  return <div className="page-content settings-layout">
    <section className="panel settings-panel"><SectionHeading title="Account" subtitle="Your sign-in and account details." />
      <label className="settings-field">Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
      <div className="settings-row"><span><strong>Change password</strong><small>Keep your account safe with a strong password.</small></span><Button onClick={() => onNotify("Password settings are ready to connect to your account.")}>Update password <Icon name="arrow" size={14} /></Button></div>
    </section>
    <section className="panel settings-panel"><SectionHeading title="Privacy & preferences" subtitle="You decide what feels right for your style studio." />
      <div className="preference-list">{preferenceOptions.map((option, index) => <div className="preference-row" key={option.title}><span><strong>{option.title}</strong><small>{option.detail}</small></span><button className={`toggle ${preferences[index] ? "toggle-on" : ""}`} role="switch" aria-checked={preferences[index]} aria-label={option.title} onClick={() => setPreferences((current) => current.map((value, i) => i === index ? !value : value))}><span /></button></div>)}</div>
    </section>
    <section className="panel settings-panel"><SectionHeading title="People & profiles" subtitle="Choose who has a personal space on this device." />
      <div className="settings-people-list">{profiles.map((profile) => <div className="settings-person" key={profile.id}><span className="profile-card-avatar">{profile.name.charAt(0).toUpperCase()}</span><span><strong>{profile.name}</strong><small>Personal MirrorMe profile</small></span>{profile.id === activeProfileId ? <span className="active-indicator">Active</span> : <button className="icon-button" aria-label={`Remove ${profile.name}`} onClick={() => onRemoveProfile(profile.id)}><Icon name="trash" size={14} /></button>}</div>)}</div>
      <form className="invite-form" onSubmit={(event) => { event.preventDefault(); if (!invite.trim()) return; onAddProfile(invite.trim()); setInvite(""); }}><label>Add a person<input value={invite} onChange={(event) => setInvite(event.target.value)} placeholder="Enter their name" /></label><Button variant="primary" type="submit"><Icon name="plus" size={15} /> Add person</Button></form>
      <p className="settings-privacy-note"><Icon name="lock" size={15} /> Profiles stay on this device in this demo. Account syncing is not connected.</p>
    </section>
  </div>;
}
