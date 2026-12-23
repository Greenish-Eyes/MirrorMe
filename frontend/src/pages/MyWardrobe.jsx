import React, { useMemo, useState } from "react";
import { Button, GarmentArt, Icon, SectionHeading } from "../components/Ui.jsx";
import { wardrobeCategories } from "../data.js";

const icons = { Tops: "👚", Bottoms: "👖", Dresses: "👗", Outerwear: "🧥", Shoes: "👟", Accessories: "👜", Other: "🧢" };

export default function MyWardrobe({ items, onAddItem, onRemoveItem, onOpenShopping, onNotify }) {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [itemCategory, setItemCategory] = useState("Tops");
  const filtered = useMemo(() => items.filter((item) => (category === "All" || item.category === category) && `${item.name} ${item.brand} ${item.category}`.toLowerCase().includes(search.toLowerCase())), [items, category, search]);

  function submitItem(event) {
    event.preventDefault();
    if (!name.trim()) return;
    onAddItem({ name: name.trim(), brand: brand.trim() || "My wardrobe", category: itemCategory, emoji: icons[itemCategory], tone: "cream" });
    setName("");
    setBrand("");
    setShowForm(false);
  }

  return <div className="page-content">
    <section className="panel page-panel">
      <SectionHeading title={`${items.length} pieces, endless possibilities`} subtitle="Your closet, organized your way." action={<Button variant="primary" onClick={() => setShowForm((current) => !current)}><Icon name="plus" size={16} /> Add a piece</Button>} />
      {showForm && <form className="wardrobe-create-form" onSubmit={submitItem}>
        <label>Item name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Favorite denim jacket" autoFocus /></label>
        <label>Brand<input value={brand} onChange={(event) => setBrand(event.target.value)} placeholder="Brand (optional)" /></label>
        <label>Category<select value={itemCategory} onChange={(event) => setItemCategory(event.target.value)}>{wardrobeCategories.filter((value) => value !== "All").map((value) => <option key={value}>{value}</option>)}</select></label>
        <Button variant="primary" type="submit">Add to wardrobe</Button>
      </form>}
      <div className="wardrobe-tools wardrobe-tools-page"><div className="filter-list" aria-label="Filter wardrobe">{wardrobeCategories.map((filter) => <button key={filter} className={`filter-chip ${category === filter ? "selected" : ""}`} onClick={() => setCategory(filter)}>{filter}</button>)}</div>
        <label className="search-box"><Icon name="search" size={16} /><input aria-label="Search wardrobe" placeholder="Search your pieces" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      </div>
      {filtered.length ? <div className="owned-wardrobe-grid">{filtered.map((item) => <article className="owned-item-card" key={item.id}><GarmentArt item={item} /><button className="owned-remove" aria-label={`Remove ${item.name}`} onClick={() => onRemoveItem(item.id)}><Icon name="trash" size={15} /></button><div className="owned-item-copy"><strong>{item.name}</strong><span>{item.brand} · {item.category}</span></div></article>)}</div> :
        <div className="empty-state"><span>Nothing here yet.</span><button onClick={() => { setCategory("All"); setSearch(""); }}>Show all wardrobe pieces</button></div>}
    </section>
    <aside className="wardrobe-tip"><Icon name="sparkle" size={20} /><div><strong>Found something online?</strong><p>Bring a product into MirrorMe and see how it works with what you own.</p></div><button onClick={onOpenShopping}>Explore shopping <Icon name="arrow" size={15} /></button></aside>
  </div>;
}
