import React, { useMemo, useState } from "react";
import { Button, GarmentArt, Icon, SectionHeading } from "../components/Ui.jsx";
import { wardrobeCategories } from "../data.js";

const icons = { Tops: "👚", Bottoms: "👖", Dresses: "👗", Outerwear: "🧥", Shoes: "👟", Accessories: "👜", Other: "🧢" };
const emptyDraft = { name: "", brand: "", category: "Tops", color: "", size: "", description: "", photo: "" };

export default function MyWardrobe({ items, savedLooks, onAddItem, onUpdateItem, onToggleFavorite, onRemoveItem, onOpenShopping, onNotify }) {
  const [category, setCategory] = useState("All");
  const [brandFilter, setBrandFilter] = useState("All");
  const [colorFilter, setColorFilter] = useState("All");
  const [sizeFilter, setSizeFilter] = useState("All");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(emptyDraft);

  const brands = useMemo(() => [...new Set(items.map((item) => item.brand).filter(Boolean))].sort(), [items]);
  const colors = useMemo(() => [...new Set(items.map((item) => item.color).filter(Boolean))].sort(), [items]);
  const sizes = useMemo(() => [...new Set(items.map((item) => item.size).filter(Boolean))].sort(), [items]);
  const filtered = useMemo(() => items.filter((item) => {
    const searchable = `${item.name} ${item.brand} ${item.category} ${item.color} ${item.size} ${item.description || ""}`.toLowerCase();
    return (category === "All" || item.category === category)
      && (brandFilter === "All" || item.brand === brandFilter)
      && (colorFilter === "All" || item.color === colorFilter)
      && (sizeFilter === "All" || item.size === sizeFilter)
      && (!favoritesOnly || item.favorite)
      && searchable.includes(search.toLowerCase());
  }), [items, category, brandFilter, colorFilter, sizeFilter, favoritesOnly, search]);

  const categoryCounts = useMemo(() => items.reduce((counts, item) => {
    counts[item.category] = (counts[item.category] || 0) + 1;
    return counts;
  }, {}), [items]);
  const topCategory = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0];
  const favoriteCount = items.filter((item) => item.favorite).length;
  const usage = useMemo(() => items.map((item) => {
    const usedIn = savedLooks.filter((look) => (look.items || []).includes(item.id)).length;
    const price = Number.parseFloat(String(item.price || "").replace(/[^0-9.]/g, ""));
    return {
      ...item,
      usedIn,
      costPerWear: price > 0 && usedIn > 0 ? price / usedIn : null,
    };
  }), [items, savedLooks]);
  const versatilePieces = [...usage].sort((a, b) => b.usedIn - a.usedIn).filter((item) => item.usedIn > 0).slice(0, 3);
  const duplicateGroups = useMemo(() => {
    const groups = {};
    items.forEach((item) => {
      const key = `${item.category}:${item.color || ""}`.toLowerCase();
      (groups[key] ||= []).push(item);
    });
    return Object.values(groups).filter((group) => group.length > 1);
  }, [items]);
  const capsuleCategories = ["Tops", "Bottoms", "Outerwear", "Shoes"];
  const capsule = capsuleCategories.flatMap((category) => items.filter((item) => item.category === category).sort((a, b) => {
    const aUsage = usage.find((entry) => entry.id === a.id)?.usedIn || 0;
    const bUsage = usage.find((entry) => entry.id === b.id)?.usedIn || 0;
    return bUsage - aUsage;
  }).slice(0, category === "Tops" ? 2 : 1));

  function openCreate() {
    setEditingId(null);
    setDraft(emptyDraft);
    setShowForm(true);
  }

  function openEdit(item) {
    setEditingId(item.id);
    setDraft({
      name: item.name || "",
      brand: item.brand || "",
      category: item.category || "Tops",
      color: item.color || "",
      size: item.size || "",
      description: item.description || "",
      photo: item.photo || "",
    });
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setDraft(emptyDraft);
  }

  function updateDraft(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function uploadPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      onNotify("Upload a JPEG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onNotify("Garment photo must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => updateDraft("photo", reader.result);
    reader.onerror = () => onNotify("That photo could not be read.");
    reader.readAsDataURL(file);
  }

  function submitItem(event) {
    event.preventDefault();
    if (!draft.name.trim()) return;
    const details = {
      name: draft.name.trim(),
      brand: draft.brand.trim() || "My wardrobe",
      category: draft.category,
      color: draft.color.trim() || "Unspecified",
      size: draft.size.trim() || "One size",
      description: draft.description.trim(),
      photo: draft.photo,
      emoji: icons[draft.category],
      tone: "cream",
    };
    if (editingId) onUpdateItem(editingId, details);
    else onAddItem(details);
    closeForm();
  }

  function resetFilters() {
    setCategory("All");
    setBrandFilter("All");
    setColorFilter("All");
    setSizeFilter("All");
    setFavoritesOnly(false);
    setSearch("");
  }

  return <div className="page-content">
    <section className="panel page-panel">
      <SectionHeading title={`${items.length} pieces, endless possibilities`} subtitle="Your closet, organized your way." action={<Button variant="primary" onClick={openCreate}><Icon name="plus" size={16} /> Add a piece</Button>} />
      {showForm && <form className="wardrobe-create-form" onSubmit={submitItem}>
        <div className="wardrobe-form-grid">
          <label>Item name<input value={draft.name} onChange={(event) => updateDraft("name", event.target.value)} placeholder="e.g. Favorite denim jacket" autoFocus required /></label>
          <label>Brand<input list="wardrobe-brand-options" value={draft.brand} onChange={(event) => updateDraft("brand", event.target.value)} placeholder="Select or enter a brand" /><datalist id="wardrobe-brand-options">{brands.map((brand) => <option key={brand} value={brand} />)}</datalist></label>
          <label>Category<select value={draft.category} onChange={(event) => updateDraft("category", event.target.value)}>{wardrobeCategories.filter((value) => value !== "All").map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>Color<input list="wardrobe-color-options" value={draft.color} onChange={(event) => updateDraft("color", event.target.value)} placeholder="e.g. Navy" /><datalist id="wardrobe-color-options">{colors.map((color) => <option key={color} value={color} />)}</datalist></label>
          <label>Size<input list="wardrobe-size-options" value={draft.size} onChange={(event) => updateDraft("size", event.target.value)} placeholder="e.g. M, 28, or One size" /><datalist id="wardrobe-size-options">{sizes.map((size) => <option key={size} value={size} />)}</datalist></label>
          <label className="wardrobe-description">Description<textarea value={draft.description} onChange={(event) => updateDraft("description", event.target.value)} placeholder="Fabric, fit, occasion, or anything you want to remember" /></label>
          <label className="wardrobe-photo-field">Garment photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} /></label>
          {draft.photo && <div className="wardrobe-photo-preview"><img src={draft.photo} alt="Garment preview" /><button type="button" onClick={() => updateDraft("photo", "")}>Remove photo</button></div>}
        </div>
        <div className="wardrobe-form-actions"><Button type="button" onClick={closeForm}>Cancel</Button><Button variant="primary" type="submit">{editingId ? "Save changes" : "Add to wardrobe"}</Button></div>
      </form>}

      <div className="wardrobe-stats" aria-label="Wardrobe statistics">
        <article><span>Pieces</span><strong>{items.length}</strong><small>Total garments</small></article>
        <article><span>Favorites</span><strong>{favoriteCount}</strong><small>Quick-access pieces</small></article>
        <article><span>Categories</span><strong>{Object.keys(categoryCounts).length}</strong><small>{topCategory ? `Most: ${topCategory[0]}` : "Start adding pieces"}</small></article>
        <article><span>Brands</span><strong>{brands.length}</strong><small>In your wardrobe</small></article>
      </div>

      <section className="sustainability-panel">
        <SectionHeading title="Make more of what you own" subtitle="Versatility, duplicate awareness, and a smaller capsule." />
        <div className="sustainability-grid">
          <article><span className="section-kicker">MOST USED</span>{versatilePieces.length ? versatilePieces.map((item) => <div className="sustainability-row" key={item.id}><strong>{item.name}</strong><span>{item.usedIn} saved outfit{item.usedIn === 1 ? "" : "s"}{item.costPerWear ? ` · $${item.costPerWear.toFixed(2)} per wear` : ""}</span></div>) : <p>Save outfits to see which pieces work hardest.</p>}</article>
          <article><span className="section-kicker">POSSIBLE DUPLICATES</span>{duplicateGroups.length ? duplicateGroups.slice(0, 3).map((group) => <div className="sustainability-row" key={group.map((item) => item.id).join("-")}><strong>{group.map((item) => item.name).join(" + ")}</strong><span>Similar category and color; compare before buying.</span></div>) : <p>No obvious category-and-color duplicates found.</p>}</article>
          <article><span className="section-kicker">CAPSULE SUGGESTION</span>{capsule.length ? <div className="capsule-pieces">{capsule.map((item) => <span key={item.id}>{item.name}</span>)}</div> : <p>Add more pieces to build a capsule.</p>}<small>Start with versatile tops, bottoms, a layer, and shoes.</small></article>
        </div>
      </section>

      <div className="wardrobe-tools wardrobe-tools-page">
        <div className="filter-list" aria-label="Filter wardrobe">{wardrobeCategories.map((filter) => <button key={filter} className={`filter-chip ${category === filter ? "selected" : ""}`} onClick={() => setCategory(filter)}>{filter}</button>)}</div>
        <div className="wardrobe-filter-row">
          <label className="search-box"><Icon name="search" size={16} /><input aria-label="Search wardrobe" placeholder="Search name, brand, color, size..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <select aria-label="Filter by brand" value={brandFilter} onChange={(event) => setBrandFilter(event.target.value)}><option value="All">All brands</option>{brands.map((brand) => <option key={brand}>{brand}</option>)}</select>
          <select aria-label="Filter by color" value={colorFilter} onChange={(event) => setColorFilter(event.target.value)}><option value="All">All colors</option>{colors.map((color) => <option key={color}>{color}</option>)}</select>
          <select aria-label="Filter by size" value={sizeFilter} onChange={(event) => setSizeFilter(event.target.value)}><option value="All">All sizes</option>{sizes.map((size) => <option key={size}>{size}</option>)}</select>
          <button className={`filter-chip favorites-filter ${favoritesOnly ? "selected" : ""}`} onClick={() => setFavoritesOnly((current) => !current)}><Icon name="heart" size={13} /> Favorites</button>
        </div>
      </div>
      {filtered.length ? <div className="owned-wardrobe-grid">{filtered.map((item) => <article className="owned-item-card" key={item.id}>
        <GarmentArt item={item} />
        <div className="owned-card-actions">
          <button className={`owned-favorite ${item.favorite ? "selected" : ""}`} aria-label={`${item.favorite ? "Remove" : "Add"} ${item.name} ${item.favorite ? "from" : "to"} favorites`} aria-pressed={Boolean(item.favorite)} onClick={() => onToggleFavorite(item.id)}><Icon name="heart" size={15} /></button>
          <button className="owned-edit" aria-label={`Edit ${item.name}`} onClick={() => openEdit(item)}><Icon name="edit" size={15} /></button>
          <button className="owned-remove" aria-label={`Remove ${item.name}`} onClick={() => onRemoveItem(item.id)}><Icon name="trash" size={15} /></button>
        </div>
        <div className="owned-item-copy"><strong>{item.name}</strong><span>{item.brand} · {item.category}</span><small>{item.color} · Size {item.size}</small>{item.description && <p>{item.description}</p>}</div>
      </article>)}</div> :
        <div className="empty-state"><span>No pieces match those filters.</span><button onClick={resetFilters}>Show all wardrobe pieces</button></div>}
    </section>
    <aside className="wardrobe-tip"><Icon name="sparkle" size={20} /><div><strong>Found something online?</strong><p>Bring a product into MirrorMe and see how it works with what you own.</p></div><button onClick={onOpenShopping}>Explore shopping <Icon name="arrow" size={15} /></button></aside>
  </div>;
}
