import React from "react";
import { Button, EmptyState, Icon, ItemCard, SectionHeading, StatCard } from "../components/Ui.jsx";

export default function Dashboard({ wardrobeItems, savedLooks, products, onNavigate, onRestoreLook, onTryProduct }) {
  const recentLooks = savedLooks.slice(0, 3);
  return <div className="page-content">
    <div className="dashboard-stats">
      <StatCard label="Pieces in your wardrobe" value={wardrobeItems.length} detail="A closet full of possibilities" icon="wardrobe" />
      <StatCard label="Looks you’ve saved" value={savedLooks.length} detail="Your personal style archive" icon="heart" />
      <StatCard label="On your wish list" value={products.length} detail="New pieces to try on" icon="shopping" />
    </div>
    <section className="panel page-panel">
      <SectionHeading title="Recently styled" subtitle="Pick up right where your style left off." action={<Button onClick={() => onNavigate("Outfits")}>All outfits <Icon name="arrow" size={16} /></Button>} />
      {recentLooks.length ? <div className="recent-look-grid">{recentLooks.map((look) => <article className="recent-look-card" key={look.id}>
        <div className="recent-look-art"><span className="look-sparkle"><Icon name="sparkle" size={19} /></span><span className="look-count">{look.items.length + look.products.length} pieces</span></div>
        <h3>{look.name}</h3><p>{look.items.length + look.products.length} pieces · Just saved</p>
        <button className="text-link" onClick={() => onRestoreLook(look)}>Recreate this look <Icon name="arrow" size={15} /></button>
      </article>)}</div> : <EmptyState icon="outfits" title="Your first look is waiting." description="Combine a few pieces in Outfit Studio and save a look to see it here." action={<Button variant="primary" onClick={() => onNavigate("Outfit Studio")}>Open Outfit Studio <Icon name="arrow" size={16} /></Button>} />}
    </section>
    <section className="dashboard-suggestions">
      <div className="suggestion-feature"><span className="suggestion-eyebrow"><Icon name="sparkle" size={15} /> YOUR DAILY EDIT</span><h2>Make room for<br />a new favorite.</h2><p>Try a fresh layer with pieces already in your wardrobe.</p><Button variant="primary" onClick={() => onNavigate("AI Stylist")}>Get a style idea <Icon name="arrow" size={16} /></Button></div>
      <div className="suggestion-products panel"><SectionHeading title="Worth a try" subtitle="A few pieces picked for your style." action={<button className="text-link" onClick={() => onNavigate("Shopping")}>Shop all <Icon name="arrow" size={15} /></button>} />
        <div className="dashboard-product-list">{products.slice(0, 2).map((item) => <div className="dashboard-product" key={item.id}><ItemCard item={item} /><button className="icon-button" aria-label={`Try on ${item.name}`} onClick={() => onTryProduct(item)}><Icon name="plus" size={17} /></button></div>)}</div>
      </div>
    </section>
  </div>;
}
