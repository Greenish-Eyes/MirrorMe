import React from "react";
import { Button, GarmentArt, Icon, SectionHeading } from "../components/Ui.jsx";

const samplePhoto = "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=85";

export default function OutfitStudio({ wardrobeItems, products, selectedOwned, selectedProducts, onToggleOwned, onToggleProduct, onSave, onGeneratePreview, previewUrl, generatingPreview, onNotify, onOpenShopping }) {
  const selectedCount = selectedOwned.length + selectedProducts.length;
  return <div className="page-content">
    <div className="studio-layout">
      <section className="panel studio-mirror-panel"><SectionHeading title="Your outfit preview" subtitle="Generate a preview of the selected outfit." action={<span className="demo-badge"><span className="status-dot" /> AI preview</span>} />
        <div className="studio-photo-frame"><img src={previewUrl || samplePhoto} alt={previewUrl ? "Generated outfit preview" : "Example outfit preview"} /><span className="photo-caption">{previewUrl ? "Generated preview" : "Example photo · Generate for a personalized preview"}</span></div>
        <div className="studio-preview-action"><Button onClick={onGeneratePreview} disabled={!selectedCount || generatingPreview}>{generatingPreview ? "Generating preview…" : "Generate visual preview"} <Icon name="sparkle" size={15} /></Button></div>
        <div className="studio-summary"><span><strong>{selectedCount}</strong> pieces in this look</span><Button variant="primary" onClick={selectedCount ? onSave : () => onNotify("Choose at least one piece before saving.")}><Icon name="heart" size={16} /> Save outfit</Button></div>
      </section>
      <section className="panel studio-closet"><SectionHeading title="Build your look" subtitle="Select items you own and pieces you’re considering." />
        <h3 className="studio-group-label">IN YOUR WARDROBE</h3><div className="studio-items">{wardrobeItems.map((item) => <button className={`studio-item ${selectedOwned.includes(item.id) ? "studio-item-selected" : ""}`} key={item.id} aria-pressed={selectedOwned.includes(item.id)} onClick={() => onToggleOwned(item.id)}><GarmentArt item={item} /><span><strong>{item.name}</strong><small>{item.brand} · {item.category}</small></span><span className="item-add-indicator"><Icon name={selectedOwned.includes(item.id) ? "check" : "plus"} size={14} /></span></button>)}</div>
        <h3 className="studio-group-label studio-products-label">ON YOUR WISH LIST</h3>
        {products.length ? <div className="studio-items">{products.map((item) => <button className={`studio-item ${selectedProducts.includes(item.id) ? "studio-item-selected" : ""}`} key={item.id} aria-pressed={selectedProducts.includes(item.id)} onClick={() => onToggleProduct(item.id)}><GarmentArt item={item} /><span><strong>{item.name}</strong><small>{item.brand} · {item.category}</small></span><span className="item-add-indicator"><Icon name={selectedProducts.includes(item.id) ? "check" : "plus"} size={14} /></span></button>)}</div> : <button className="text-link" onClick={onOpenShopping}>Import a product to try it on <Icon name="arrow" size={15} /></button>}
      </section>
    </div>
  </div>;
}
