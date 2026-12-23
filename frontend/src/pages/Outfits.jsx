import React from "react";
import { Button, EmptyState, Icon, SectionHeading } from "../components/Ui.jsx";

export default function Outfits({ looks, wardrobeItems, products, onRestore, onDelete, onNewLook }) {
  const itemName = (id) => [...wardrobeItems, ...products].find((item) => item.id === id)?.name;
  return <div className="page-content"><section className="panel page-panel">
    <SectionHeading title={`${looks.length} saved ${looks.length === 1 ? "look" : "looks"}`} subtitle="Recreate a favorite, or make a new combination." action={<Button variant="primary" onClick={onNewLook}><Icon name="plus" size={16} /> Create a look</Button>} />
    {looks.length === 0 ? <EmptyState icon="outfits" title="Your next favorite is one outfit away." description="Combine a few pieces in Outfit Studio and save the look to build your collection." action={<Button variant="primary" onClick={onNewLook}>Open Outfit Studio <Icon name="arrow" size={16} /></Button>} /> :
      <div className="saved-outfit-grid">{looks.map((look) => {
        const pieces = [...look.items, ...look.products].map(itemName).filter(Boolean);
        return <article className="saved-outfit-card" key={look.id}><div className="saved-outfit-art"><Icon name="sparkle" size={27} /><span>{pieces.length} pieces</span></div><div className="saved-outfit-copy"><span className="section-kicker">SAVED LOOK</span><h3>{look.name}</h3><p>{pieces.join(" · ")}</p><div className="saved-outfit-actions"><Button variant="primary" onClick={() => onRestore(look)}><Icon name="refresh" size={15} /> Regenerate</Button><button className="icon-button" aria-label={`Delete ${look.name}`} onClick={() => onDelete(look.id)}><Icon name="trash" size={15} /></button></div></div></article>;
      })}</div>}
  </section></div>;
}
