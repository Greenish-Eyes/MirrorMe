import React, { useMemo, useState } from "react";
import { Button, EmptyState, Icon, SectionHeading } from "../components/Ui.jsx";

export default function Outfits({ looks, wardrobeItems, products, onRestore, onUpdateLook, onDelete, onNewLook }) {
  const [filters, setFilters] = useState({ occasion: "All", season: "All", style: "All" });
  const [openLook, setOpenLook] = useState(null);
  const [draft, setDraft] = useState(null);
  const itemName = (id) => [...wardrobeItems, ...products].find((item) => item.id === id)?.name;
  const itemDetails = (id) => [...wardrobeItems, ...products].find((item) => item.id === id);
  const filteredLooks = useMemo(() => looks.filter((look) =>
    (filters.occasion === "All" || look.occasion === filters.occasion)
    && (filters.season === "All" || look.season === filters.season)
    && (filters.style === "All" || look.style === filters.style)
  ), [looks, filters]);

  function openDetails(look) {
    setOpenLook(look);
    setDraft({ ...look });
  }

  function closeDetails() {
    setOpenLook(null);
    setDraft(null);
  }

  function updateDraft(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function saveDetails(event) {
    event.preventDefault();
    onUpdateLook(draft.id, {
      name: draft.name.trim() || "Untitled look",
      occasion: draft.occasion,
      season: draft.season,
      style: draft.style,
      scheduledDate: draft.scheduledDate,
      hairstyle: draft.hairstyle,
    });
    setOpenLook((current) => ({ ...current, ...draft }));
  }

  return <div className="page-content"><section className="panel page-panel">
    <SectionHeading title={`${looks.length} saved ${looks.length === 1 ? "look" : "looks"}`} subtitle="Recreate a favorite, or make a new combination." action={<Button variant="primary" onClick={onNewLook}><Icon name="plus" size={16} /> Create a look</Button>} />
    {looks.length === 0 ? <EmptyState icon="outfits" title="Your next favorite is one outfit away." description="Combine a few pieces in Outfit Studio and save the look to build your collection." action={<Button variant="primary" onClick={onNewLook}>Open Outfit Studio <Icon name="arrow" size={16} /></Button>} /> :
      <>
        <div className="outfit-filters">
          <label>Occasion<select value={filters.occasion} onChange={(event) => setFilters((current) => ({ ...current, occasion: event.target.value }))}><option>All</option>{["Everyday", "Work", "Evening", "Travel", "Special"].map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>Season<select value={filters.season} onChange={(event) => setFilters((current) => ({ ...current, season: event.target.value }))}><option>All</option>{["Any season", "Spring", "Summer", "Fall", "Winter"].map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>Style<select value={filters.style} onChange={(event) => setFilters((current) => ({ ...current, style: event.target.value }))}><option>All</option>{["Casual", "Smart", "Minimal", "Statement", "Sporty"].map((value) => <option key={value}>{value}</option>)}</select></label>
          {(filters.occasion !== "All" || filters.season !== "All" || filters.style !== "All") && <Button onClick={() => setFilters({ occasion: "All", season: "All", style: "All" })}>Clear filters</Button>}
        </div>
        {filteredLooks.length === 0 ? <EmptyState icon="outfits" title="No looks match these filters." description="Clear a filter or save a look that fits this combination." /> :
        <div className="saved-outfit-grid">{filteredLooks.map((look) => {
        const pieces = [...look.items, ...look.products].map(itemName).filter(Boolean);
        return <article className="saved-outfit-card" key={look.id}><div className="saved-outfit-art"><Icon name="sparkle" size={27} /><span>{pieces.length} pieces</span>{look.favorite && <span className="favorite-badge"><Icon name="heart" size={12} /> Favorite</span>}</div><div className="saved-outfit-copy"><span className="section-kicker">{look.occasion || "SAVED LOOK"} · {look.season || "Any season"}</span><h3>{look.name}</h3><p>{pieces.join(" · ")}</p>{look.scheduledDate && <small className="scheduled-date">Planned for {look.scheduledDate}</small>}<div className="saved-outfit-actions"><Button variant="primary" onClick={() => openDetails(look)}><Icon name="outfits" size={15} /> View outfit</Button><button className={`icon-button ${look.favorite ? "is-favorite" : ""}`} aria-label={`${look.favorite ? "Unfavorite" : "Favorite"} ${look.name}`} onClick={() => onUpdateLook(look.id, { favorite: !look.favorite })}><Icon name="heart" size={15} /></button><button className="icon-button" aria-label={`Delete ${look.name}`} onClick={() => onDelete(look.id)}><Icon name="trash" size={15} /></button></div></div></article>;
        })}</div>}
      </>}
    {openLook && draft && <div className="product-detail-overlay" onClick={closeDetails}><section className="outfit-detail-dialog" role="dialog" aria-modal="true" aria-label={`${openLook.name} details`} onClick={(event) => event.stopPropagation()}>
      <button className="product-detail-close" aria-label="Close outfit details" onClick={closeDetails}><Icon name="close" size={18} /></button>
      <span className="section-kicker">YOUR SAVED OUTFIT</span><h2>{openLook.name}</h2>
      <div className="outfit-composition"><h3>Included garments</h3>{[...openLook.items, ...openLook.products].map((id) => itemDetails(id)).filter(Boolean).map((item) => <div className="outfit-composition-item" key={item.id}><span>{item.emoji || "👕"}</span><span><strong>{item.name}</strong><small>{item.brand} · {item.category}</small></span></div>)}</div>
      {openLook.hairstyle && <div className="outfit-hairstyle"><Icon name="stylist" size={17} /><span><strong>Hairstyle recommendation</strong><small>{openLook.hairstyle}</small></span></div>}
      {openLook.hairstylePreview && <img className="outfit-hairstyle-preview" src={openLook.hairstylePreview} alt={`${openLook.hairstyle} hairstyle preview`} />}
      <form className="outfit-edit-form" onSubmit={saveDetails}>
        <label>Outfit name<input value={draft.name} onChange={(event) => updateDraft("name", event.target.value)} required /></label>
        <label>Occasion<select value={draft.occasion || "Everyday"} onChange={(event) => updateDraft("occasion", event.target.value)}>{["Everyday", "Work", "Evening", "Travel", "Special"].map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Season<select value={draft.season || "Any season"} onChange={(event) => updateDraft("season", event.target.value)}>{["Any season", "Spring", "Summer", "Fall", "Winter"].map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Style<select value={draft.style || "Casual"} onChange={(event) => updateDraft("style", event.target.value)}>{["Casual", "Smart", "Minimal", "Statement", "Sporty"].map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Plan a date<input type="date" value={draft.scheduledDate || ""} onChange={(event) => updateDraft("scheduledDate", event.target.value)} /></label>
        <label>Hairstyle recommendation<input value={draft.hairstyle || ""} onChange={(event) => updateDraft("hairstyle", event.target.value)} placeholder="Add a hairstyle" /></label>
        <div className="outfit-edit-actions"><Button type="submit" variant="primary">Save changes</Button><Button type="button" onClick={() => { closeDetails(); onRestore(openLook); }}>Edit garments in studio</Button></div>
      </form>
    </section></div>}
  </section></div>;
}
