import React, { useEffect, useMemo, useState } from "react";
import { Button, GarmentArt, Icon, SectionHeading } from "../components/Ui.jsx";

const categories = ["Tops", "Bottoms", "Dresses", "Outerwear", "Shoes", "Accessories", "Other"];
const emptyManualDraft = {
  url: "",
  name: "",
  brand: "",
  category: "Tops",
  price: "",
  color: "",
  sizes: "",
  description: "",
  photo: "",
  sizeChartText: "",
};

function metaContent(document, selectors) {
  for (const selector of selectors) {
    const value = document.querySelector(selector)?.getAttribute("content");
    if (value?.trim()) return value.trim();
  }
  return "";
}

function titleFromUrl(url) {
  const segment = url.pathname.split("/").filter(Boolean).pop() || "New find";
  return segment.replace(/\.[a-z]+$/i, "").replace(/[-_]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function brandFromUrl(url) {
  const host = url.hostname.replace(/^www\./, "");
  const name = host.split(".")[0].replace(/[-_]+/g, " ");
  return name.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function categoryFromText(text) {
  const value = text.toLowerCase();
  if (/shoe|sneaker|loafer|boot/.test(value)) return "Shoes";
  if (/dress|gown/.test(value)) return "Dresses";
  if (/coat|jacket|blazer|cardigan/.test(value)) return "Outerwear";
  if (/pants|jeans|trouser|skirt|short/.test(value)) return "Bottoms";
  if (/bag|hat|scarf|belt|accessory/.test(value)) return "Accessories";
  if (/shirt|top|tee|sweater|knit|tank|blouse/.test(value)) return "Tops";
  return "Other";
}

function resolveImage(url, imageUrl) {
  if (!imageUrl) return "";
  try {
    return new URL(imageUrl, url).href;
  } catch {
    return "";
  }
}

async function extractProductFromUrl(url, preferredName) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url.href, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("The store page could not be read.");
    const document = new DOMParser().parseFromString(await response.text(), "text/html");
    const title = metaContent(document, ['meta[property="og:title"]', 'meta[name="twitter:title"]']) || document.title;
    const brand = metaContent(document, ['meta[property="product:brand"]', 'meta[property="og:site_name"]']);
    const image = metaContent(document, ['meta[property="og:image"]', 'meta[name="twitter:image"]']);
    const price = metaContent(document, ['meta[property="product:price:amount"]', 'meta[property="og:price:amount"]']);
    const currency = metaContent(document, ['meta[property="product:price:currency"]', 'meta[property="og:price:currency"]']);
    const description = metaContent(document, ['meta[property="og:description"]', 'meta[name="description"]']);
    const name = preferredName?.trim() || title?.trim() || titleFromUrl(url);
    const finalUrl = new URL(response.url || url.href);
    return {
      name,
      brand: brand || brandFromUrl(finalUrl),
      category: categoryFromText(`${name} ${description}`),
      color: "",
      price: price ? `${currency || ""}${price}`.trim() : "View price",
      description,
      photo: resolveImage(finalUrl, image),
      url: finalUrl.href,
      sizes: [],
      selectedSize: "",
      sizeChart: null,
      source: "url",
      wishlist: true,
      emoji: "🛍️",
      tone: "sand",
    };
  } finally {
    clearTimeout(timeout);
  }
}

function parseSizeChart(text) {
  const rows = text.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
    const [size, measurements] = line.split(":");
    if (!size || !measurements) return null;
    const values = measurements.split(",").map((value) => value.trim());
    return {
      size: size.trim(),
      chest: values[0] || "",
      waist: values[1] || "",
      hips: values[2] || "",
      inseam: values[3] || "",
    };
  }).filter(Boolean);
  return rows.length ? { unit: "cm", rows } : null;
}

const fitTargets = { slim: 2, regular: 5, oversized: 9 };
const chartFields = ["chest", "waist", "hips", "inseam", "footLength"];

function measurementComparisons(product, profile) {
  const row = product?.sizeChart?.rows?.find((chartRow) => chartRow.size === product.selectedSize);
  if (!row) return [];
  return chartFields.filter((key) => profile?.measurements?.[key] && row[key]).map((key) => {
    const body = Number(profile.measurements[key]);
    const garment = Number(row[key]);
    const difference = garment - body;
    const tolerance = key === "footLength" ? 0.5 : 4;
    return {
      key,
      body,
      garment,
      difference,
      status: Math.abs(difference) <= tolerance ? "Matches" : difference < 0 ? "Differs — tight" : "Differs — roomy",
    };
  }).filter((item) => Number.isFinite(item.body) && Number.isFinite(item.garment));
}

function recommendSize(product, profile) {
  const rows = product?.sizeChart?.rows || [];
  const preference = profile?.fitPreference || "regular";
  const targetEase = fitTargets[preference] ?? fitTargets.regular;
  const candidates = rows.map((row) => {
    const comparisons = chartFields.filter((key) => profile?.measurements?.[key] && row[key]).map((key) => {
      const ease = Number(row[key]) - Number(profile.measurements[key]);
      return { ease, weight: key === "footLength" ? 2 : 1 };
    }).filter((item) => Number.isFinite(item.ease));
    if (!comparisons.length) return { row, score: Number.POSITIVE_INFINITY };
    const score = comparisons.reduce((total, item) => total + Math.abs(item.ease - targetEase) * item.weight, 0)
      / comparisons.reduce((total, item) => total + item.weight, 0);
    return { row, score };
  }).filter((item) => Number.isFinite(item.score));
  if (!candidates.length) return null;
  candidates.sort((left, right) => left.score - right.score);
  return candidates[0].row.size;
}

export default function Shopping({ products, wardrobeItems, savedLooks, activeProfile, onImport, onUpdateProduct, onUpdateProfile, onRemoveProduct, onTryOn, onNotify }) {
  const [url, setUrl] = useState("");
  const [productName, setProductName] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [importMode, setImportMode] = useState("url");
  const [extracting, setExtracting] = useState(false);
  const [manualDraft, setManualDraft] = useState(emptyManualDraft);
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [selectedSize, setSelectedSize] = useState("");
  const [brandSizeDraft, setBrandSizeDraft] = useState("");
  const [fitPreference, setFitPreference] = useState(activeProfile?.fitPreference || "regular");

  const selectedProduct = useMemo(() => products.find((product) => product.id === selectedProductId), [products, selectedProductId]);
  const selectedChartRow = selectedProduct?.sizeChart?.rows?.find((row) => row.size === selectedSize);
  const visibleChartFields = selectedProduct?.sizeChart?.rows?.length
    ? ["chest", "waist", "hips", "inseam", "footLength"].filter((field) => selectedProduct.sizeChart.rows.some((row) => row[field]))
    : [];
  const comparisons = useMemo(() => measurementComparisons({ ...selectedProduct, selectedSize }, activeProfile), [selectedProduct, selectedSize, activeProfile]);
  const recommendation = useMemo(() => recommendSize(selectedProduct, { ...activeProfile, fitPreference }), [selectedProduct, activeProfile, fitPreference]);
  const purchaseAnalysis = useMemo(() => {
    if (!selectedProduct) return null;
    const sameCategory = wardrobeItems.filter((item) => item.category === selectedProduct.category);
    const similar = sameCategory
      .map((item) => ({
        item,
        similarity: (item.color && selectedProduct.color && item.color.toLowerCase() === selectedProduct.color.toLowerCase() ? 2 : 0)
          + (item.brand && selectedProduct.brand && item.brand.toLowerCase() === selectedProduct.brand.toLowerCase() ? 1 : 0),
      }))
      .filter((entry) => entry.similarity > 0)
      .sort((a, b) => b.similarity - a.similarity);
    const possibleOutfits = sameCategory.length ? Math.max(1, sameCategory.length + 1) : 1;
    const price = Number.parseFloat(String(selectedProduct.price || "").replace(/[^0-9.]/g, ""));
    return {
      possibleOutfits,
      similar: similar.slice(0, 3).map((entry) => entry.item),
      costPerWear: price > 0 ? price / possibleOutfits : null,
    };
  }, [selectedProduct, wardrobeItems, savedLooks]);

  useEffect(() => {
    setFitPreference(activeProfile?.fitPreference || "regular");
  }, [activeProfile?.id, activeProfile?.fitPreference]);

  useEffect(() => {
    setBrandSizeDraft(activeProfile?.brandSizes?.[selectedProduct?.brand] || "");
  }, [activeProfile, selectedProduct?.brand]);

  function openImport(mode = "url") {
    setImportMode(mode);
    setShowImport(true);
  }

  function closeImport() {
    setShowImport(false);
    setUrl("");
    setProductName("");
    setManualDraft(emptyManualDraft);
    setImportMode("url");
  }

  function switchToManual(prefilledUrl = "") {
    let brand = "";
    try {
      brand = prefilledUrl ? brandFromUrl(new URL(prefilledUrl)) : "";
    } catch {
      brand = "";
    }
    setImportMode("manual");
    setManualDraft((current) => ({
      ...current,
      url: prefilledUrl,
      name: productName.trim(),
      brand,
    }));
  }

  async function submitUrlImport(event) {
    event.preventDefault();
    let parsedUrl;
    try {
      parsedUrl = new URL(url);
      if (!["http:", "https:"].includes(parsedUrl.protocol)) throw new Error("Unsupported URL");
    } catch {
      onNotify("Enter a complete product link, including https://.");
      return;
    }

    setExtracting(true);
    try {
      const product = await extractProductFromUrl(parsedUrl, productName);
      onImport(product);
      closeImport();
    } catch {
      switchToManual(parsedUrl.href);
      onNotify("Automatic extraction failed. Enter the product details and photo manually.");
    } finally {
      setExtracting(false);
    }
  }

  function updateManual(field, value) {
    setManualDraft((current) => ({ ...current, [field]: value }));
  }

  function uploadManualPhoto(event) {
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
    reader.onload = () => updateManual("photo", reader.result);
    reader.onerror = () => onNotify("That photo could not be read.");
    reader.readAsDataURL(file);
  }

  function submitManualImport(event) {
    event.preventDefault();
    if (!manualDraft.name.trim() || !manualDraft.brand.trim()) {
      onNotify("Enter a product name and brand.");
      return;
    }
    const sizes = manualDraft.sizes.split(",").map((size) => size.trim()).filter(Boolean);
    const sizeChart = parseSizeChart(manualDraft.sizeChartText);
    onImport({
      name: manualDraft.name.trim(),
      brand: manualDraft.brand.trim(),
      category: manualDraft.category,
      color: manualDraft.color.trim(),
      price: manualDraft.price.trim() || "View price",
      description: manualDraft.description.trim(),
      photo: manualDraft.photo,
      url: manualDraft.url.trim(),
      sizes: sizes.length ? sizes : sizeChart?.rows.map((row) => row.size) || [],
      selectedSize: "",
      sizeChart,
      source: "manual",
      wishlist: true,
      emoji: "🛍️",
      tone: "sand",
    });
    closeImport();
  }

  function openDetails(product) {
    setSelectedProductId(product.id);
    setSelectedSize(product.selectedSize || product.sizes?.[0] || "");
  }

  function saveBrandSize() {
    if (!brandSizeDraft.trim()) {
      onNotify("Enter the size you usually wear for this brand.");
      return;
    }
    onUpdateProfile(activeProfile.id, {
      brandSizes: {
        ...(activeProfile.brandSizes || {}),
        [selectedProduct.brand]: brandSizeDraft.trim(),
      },
    });
    onNotify(`${selectedProduct.brand} size saved as ${brandSizeDraft.trim()}.`);
  }

  function updateFitPreference(value) {
    setFitPreference(value);
    onUpdateProfile(activeProfile.id, { fitPreference: value });
  }

  function saveSize() {
    if (!selectedSize) {
      onNotify("Select an available size.");
      return;
    }
    onUpdateProduct(selectedProduct.id, { selectedSize });
    onNotify(`${selectedSize} selected for ${selectedProduct.name}.`);
  }

  function removeSelectedProduct() {
    onRemoveProduct(selectedProduct.id);
    setSelectedProductId(null);
  }

  return <div className="page-content">
    <section className="shopping-banner">
      <div><span className="section-kicker">SHOP WITH YOUR WARDROBE IN MIND</span><h2>Love it in the store.<br />See it in your style.</h2><p>Import a product link, then bring it into Outfit Studio to make a look that’s all yours.</p><Button variant="primary" onClick={() => openImport("url")}><Icon name="link" size={16} /> Import a product</Button></div>
      <div className="shopping-banner-art"><span>🛍️</span><span>✳</span><span>♡</span></div>
    </section>

    {showImport && <form className="import-form panel product-import-form" onSubmit={importMode === "url" ? submitUrlImport : submitManualImport}>
      <div className="import-form-heading"><h3>{importMode === "url" ? "Bring a product into MirrorMe" : "Enter product details manually"}</h3><p>{importMode === "url" ? "We will read the public product page for name, brand, price, and image metadata." : "Use this when a store blocks automatic extraction."}</p></div>
      {importMode === "url" ? <>
        <label>Product link<input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://your-favorite-store.com/item" required /></label>
        <label>Product name <span className="optional-label">optional override</span><input value={productName} onChange={(event) => setProductName(event.target.value)} placeholder="e.g. Cropped wool jacket" /></label>
        <div className="import-form-actions"><Button type="button" onClick={() => switchToManual(url)}>Enter manually</Button><Button variant="primary" type="submit" disabled={extracting}>{extracting ? "Reading product…" : "Import to Wishlist"} <Icon name="arrow" size={15} /></Button></div>
      </> : <>
        <div className="manual-import-grid">
          <label>Product name<input value={manualDraft.name} onChange={(event) => updateManual("name", event.target.value)} required /></label>
          <label>Brand<input value={manualDraft.brand} onChange={(event) => updateManual("brand", event.target.value)} required /></label>
          <label>Category<select value={manualDraft.category} onChange={(event) => updateManual("category", event.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
          <label>Color<input value={manualDraft.color} onChange={(event) => updateManual("color", event.target.value)} placeholder="e.g. Navy" /></label>
          <label>Price<input value={manualDraft.price} onChange={(event) => updateManual("price", event.target.value)} placeholder="e.g. $98" /></label>
          <label>Original link<input type="url" value={manualDraft.url} onChange={(event) => updateManual("url", event.target.value)} placeholder="https://..." /></label>
          <label>Available sizes<input value={manualDraft.sizes} onChange={(event) => updateManual("sizes", event.target.value)} placeholder="XS, S, M, L" /></label>
          <label className="manual-description">Description<textarea value={manualDraft.description} onChange={(event) => updateManual("description", event.target.value)} placeholder="Fabric, fit, or other details" /></label>
          <label className="manual-chart">Size chart <span className="optional-label">one line per size: S: 86,72,92</span><textarea value={manualDraft.sizeChartText} onChange={(event) => updateManual("sizeChartText", event.target.value)} placeholder={"S: 86, 72, 92\nM: 90, 76, 96"} /></label>
          <label className="manual-photo">Garment photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadManualPhoto} /></label>
          {manualDraft.photo && <div className="manual-photo-preview"><img src={manualDraft.photo} alt="Garment preview" /><button type="button" onClick={() => updateManual("photo", "")}>Remove photo</button></div>}
        </div>
        <div className="import-form-actions"><Button type="button" onClick={() => setImportMode("url")}>Use product link</Button><Button type="button" onClick={closeImport}>Cancel</Button><Button variant="primary" type="submit">Save to Wishlist</Button></div>
      </>}
    </form>}

    <section className="panel page-panel">
      <SectionHeading title={`My Wishlist · ${products.length}`} subtitle="Saved products, sizes, and size charts in one place." />
      {products.length ? <div className="shopping-product-grid">{products.map((item) => <article className="shop-card product-card" key={item.id}>
        <GarmentArt item={item} />
        <div className="shop-item-info"><div><h3>{item.name}</h3><p>{item.brand} · {item.category}</p></div><strong>{item.price}</strong></div>
        {item.selectedSize && <span className="product-selected-size">Selected size: {item.selectedSize}</span>}
        <div className="product-card-actions"><Button onClick={() => openDetails(item)}>View details</Button><Button onClick={() => onTryOn(item)}><Icon name="sparkle" size={15} /> Try on</Button></div>
        <button className="remove-wishlist" onClick={() => onRemoveProduct(item.id)}><Icon name="trash" size={14} /> Remove from Wishlist</button>
      </article>)}</div> : <div className="empty-state"><span>Your Wishlist is empty.</span><button onClick={() => openImport("url")}>Import your first product</button></div>}
    </section>

    {selectedProduct && <div className="product-detail-overlay" onClick={() => setSelectedProductId(null)}>
      <section className="product-detail-dialog" role="dialog" aria-modal="true" aria-label={`${selectedProduct.name} details`} onClick={(event) => event.stopPropagation()}>
        <button className="product-detail-close" aria-label="Close product details" onClick={() => setSelectedProductId(null)}><Icon name="close" size={18} /></button>
        <div className="product-detail-hero"><GarmentArt item={selectedProduct} /><div><span className="section-kicker">{selectedProduct.brand}</span><h2>{selectedProduct.name}</h2><p>{selectedProduct.category}{selectedProduct.color ? ` · ${selectedProduct.color}` : ""}</p><strong>{selectedProduct.price}</strong>{selectedProduct.description && <p className="product-detail-description">{selectedProduct.description}</p>}</div></div>
        <div className="product-detail-section"><h3>Choose a size</h3>{selectedProduct.sizes?.length ? <div className="size-options">{selectedProduct.sizes.map((size) => <button key={size} className={selectedSize === size ? "selected" : ""} onClick={() => setSelectedSize(size)}>{size}</button>)}</div> : <p>No available sizes were imported.</p>}<div className="size-save-row"><Button variant="primary" onClick={saveSize}>Save selected size</Button>{selectedProduct.url && <a className="product-source" href={selectedProduct.url} target="_blank" rel="noreferrer">Open original shopping page <Icon name="arrow" size={14} /></a>}</div></div>
        <div className="product-detail-section"><h3>Your fit preferences</h3><div className="fit-preference-options">{["slim", "regular", "oversized"].map((fit) => <button key={fit} className={fitPreference === fit ? "selected" : ""} onClick={() => updateFitPreference(fit)}>{fit}</button>)}</div><p className="size-chart-unit">Recommendations will adjust for the amount of ease you prefer.</p></div>
        <div className="product-detail-section"><h3>Brand size chart</h3>{selectedProduct.sizeChart?.rows?.length ? <>
          <div className="size-chart-scroll"><table className="size-chart"><thead><tr><th>Size</th>{visibleChartFields.map((field) => <th key={field}>{field === "footLength" ? "Foot length" : field}</th>)}</tr></thead><tbody>{selectedProduct.sizeChart.rows.map((row) => <tr key={row.size} className={selectedSize === row.size ? "selected" : ""}><td>{row.size}</td>{visibleChartFields.map((field) => <td key={field}>{row[field] || "—"}</td>)}</tr>)}</tbody></table></div>
          <p className="size-chart-unit">Measurements in {selectedProduct.sizeChart.unit || "cm"}.</p>
          {recommendation && <div className="size-recommendation"><strong>Recommended size: {recommendation}</strong><span>Based on your measurements and {fitPreference} fit preference.</span>{activeProfile?.brandSizes?.[selectedProduct.brand] && <span>Your usual {selectedProduct.brand} size: {activeProfile.brandSizes[selectedProduct.brand]}.</span>}</div>}
          {selectedChartRow && <div className="fit-comparison"><strong>Measurement comparison</strong>{comparisons.length ? comparisons.map((item) => <span key={item.key}>{item.key}: {item.status} ({item.garment} chart vs {item.body} yours)</span>) : <span>Add chest, waist, hips, inseam, or foot length measurements to compare fit.</span>}</div>}
        </> : <p>No size chart is available for this product.</p>}</div>
        <div className="product-detail-section"><h3>Save your usual brand size</h3><div className="brand-size-save"><input value={brandSizeDraft} onChange={(event) => setBrandSizeDraft(event.target.value)} placeholder={`Your usual ${selectedProduct.brand} size`} aria-label={`Usual ${selectedProduct.brand} size`} /><Button onClick={saveBrandSize}>Save brand size</Button></div>{activeProfile?.brandSizes?.[selectedProduct.brand] && <p className="size-chart-unit">Saved for {selectedProduct.brand}: {activeProfile.brandSizes[selectedProduct.brand]}</p>}</div>
        {purchaseAnalysis && <div className="product-detail-section sustainability-buy"><h3>Smart shopping check</h3><div className="purchase-analysis"><strong>{purchaseAnalysis.possibleOutfits} potential outfits</strong><span>Estimated with this purchase and your existing wardrobe.</span>{purchaseAnalysis.costPerWear && <span>Estimated cost per wear: ${purchaseAnalysis.costPerWear.toFixed(2)}</span>}</div>{purchaseAnalysis.similar.length ? <div className="replacement-list"><strong>Consider these wardrobe pieces first</strong>{purchaseAnalysis.similar.map((item) => <span key={item.id}>{item.name} · {item.color} · {item.category}</span>)}</div> : <p>This category is currently underrepresented in your wardrobe.</p>}</div>}
        <div className="product-detail-footer"><Button onClick={() => onTryOn(selectedProduct)}><Icon name="sparkle" size={15} /> Try with my wardrobe</Button><button className="remove-wishlist" onClick={removeSelectedProduct}><Icon name="trash" size={14} /> Remove from Wishlist</button></div>
      </section>
    </div>}
  </div>;
}
