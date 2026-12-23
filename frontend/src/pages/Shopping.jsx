import React, { useState } from "react";
import { Button, GarmentArt, Icon, SectionHeading } from "../components/Ui.jsx";

export default function Shopping({ products, onImport, onTryOn, onNotify }) {
  const [url, setUrl] = useState("");
  const [productName, setProductName] = useState("");
  const [showImport, setShowImport] = useState(false);

  function submitImport(event) {
    event.preventDefault();
    if (!url.trim()) {
      onNotify("Paste a product link to import it.");
      return;
    }
    try {
      const parsed = new URL(url);
      onImport({ name: productName.trim() || "New find", brand: parsed.hostname.replace(/^www\./, ""), category: "Other", emoji: "🛍️", tone: "sand", price: "View price", url: parsed.href });
      setUrl("");
      setProductName("");
      setShowImport(false);
    } catch {
      onNotify("Enter a complete product link, including https://.");
    }
  }

  return <div className="page-content">
    <section className="shopping-banner"><div><span className="section-kicker">SHOP WITH YOUR WARDROBE IN MIND</span><h2>Love it in the store.<br />See it in your style.</h2><p>Import a product link, then bring it into Outfit Studio to make a look that’s all yours.</p><Button variant="primary" onClick={() => setShowImport((current) => !current)}><Icon name="link" size={16} /> Import a product</Button></div><div className="shopping-banner-art"><span>🛍️</span><span>✳</span><span>♡</span></div></section>
    {showImport && <form className="import-form panel" onSubmit={submitImport}><div><h3>Bring a product into MirrorMe</h3><p>Paste any product page URL to add it to your try-on list.</p></div><label>Product link<input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://your-favorite-store.com/item" /></label><label>Product name <span className="optional-label">optional</span><input value={productName} onChange={(event) => setProductName(event.target.value)} placeholder="e.g. Cropped wool jacket" /></label><Button variant="primary" type="submit">Add product <Icon name="arrow" size={15} /></Button></form>}
    <section className="panel page-panel"><SectionHeading title="Pieces to try" subtitle="A few finds to get your next look started." />
      <div className="shopping-product-grid">{products.map((item) => <article className="shop-card product-card" key={item.id}><GarmentArt item={item} /><div className="shop-item-info"><div><h3>{item.name}</h3><p>{item.brand} · {item.category}</p></div><strong>{item.price}</strong></div>{item.url && <a className="product-source" href={item.url} target="_blank" rel="noreferrer">View product <Icon name="arrow" size={14} /></a>}<Button onClick={() => onTryOn(item)}><Icon name="sparkle" size={15} /> Try with my wardrobe</Button></article>)}</div>
    </section>
  </div>;
}
