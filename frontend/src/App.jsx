import React, { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./components/Ui.jsx";
import { pageCopy, pageNavigation, profileSeed, shoppingSeed, wardrobeSeed } from "./data.js";
import AIStylist from "./pages/AIStylist.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import MyProfile from "./pages/MyProfile.jsx";
import MyWardrobe from "./pages/MyWardrobe.jsx";
import OutfitStudio from "./pages/OutfitStudio.jsx";
import Outfits from "./pages/Outfits.jsx";
import Settings from "./pages/Settings.jsx";
import Shopping from "./pages/Shopping.jsx";

const startingOwnedItems = ["trench", "tank", "jeans", "sneakers"];

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [profiles, setProfiles] = useState(profileSeed);
  const [activeProfileId, setActiveProfileId] = useState(profileSeed[0].id);
  const [wardrobeItems, setWardrobeItems] = useState(wardrobeSeed);
  const [products, setProducts] = useState(shoppingSeed);
  const [selectedOwned, setSelectedOwned] = useState(startingOwnedItems);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [savedLooks, setSavedLooks] = useState([]);
  const [editingLookId, setEditingLookId] = useState(null);
  const [hairstyleRecommendation, setHairstyleRecommendation] = useState("");
  const [outfitPreviewUrl, setOutfitPreviewUrl] = useState("");
  const [generatingPreview, setGeneratingPreview] = useState(false);
  const [notice, setNotice] = useState("");
  const noticeTimeout = useRef(null);
  const activeProfile = useMemo(() => profiles.find((profile) => profile.id === activeProfileId) || profiles[0] || { id: "", name: "You" }, [profiles, activeProfileId]);
  const [title, description] = pageCopy[activePage];

  useEffect(() => () => window.clearTimeout(noticeTimeout.current), []);

  function notify(message) {
    window.clearTimeout(noticeTimeout.current);
    setNotice(message);
    noticeTimeout.current = window.setTimeout(() => setNotice(""), 2800);
  }

  function addWardrobeItem(item) {
    setWardrobeItems((current) => [{ ...item, id: `closet-${Date.now()}`, size: item.size || "One size" }, ...current]);
    notify("Piece added to your wardrobe.");
  }

  function updateWardrobeItem(id, details) {
    setWardrobeItems((current) => current.map((item) => item.id === id ? { ...item, ...details } : item));
    notify("Piece details updated.");
  }

  function toggleWardrobeFavorite(id) {
    setWardrobeItems((current) => current.map((item) => item.id === id ? { ...item, favorite: !item.favorite } : item));
  }

  function addProduct(product) {
    const newProduct = { ...product, id: `product-${Date.now()}` };
    setProducts((current) => [newProduct, ...current]);
    notify("Product saved to your Wishlist.");
  }

  function updateProduct(id, details) {
    setProducts((current) => current.map((product) => product.id === id ? { ...product, ...details } : product));
  }

  function removeProduct(id) {
    setProducts((current) => current.filter((product) => product.id !== id));
    setSelectedProducts((current) => current.filter((productId) => productId !== id));
    notify("Product removed from your Wishlist.");
  }

  function tryProduct(item) {
    setSelectedProducts((current) => current.includes(item.id) ? current : [...current, item.id]);
    setActivePage("Outfit Studio");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleSelection(setter, id) {
    setter((current) => current.includes(id) ? current.filter((itemId) => itemId !== id) : [...current, id]);
  }

  function saveLook() {
    if (!selectedOwned.length && !selectedProducts.length) {
      notify("Add at least one piece to your look before saving.");
      return;
    }
    if (editingLookId) {
      setSavedLooks((current) => current.map((look) => look.id === editingLookId ? {
        ...look,
        items: [...selectedOwned],
        products: [...selectedProducts],
        hairstyle: hairstyleRecommendation || look.hairstyle,
        updatedAt: new Date().toISOString(),
      } : look));
      setEditingLookId(null);
      notify("Outfit updated.");
      return;
    }
    setSavedLooks((current) => [{
      id: Date.now(),
      name: `Look ${current.length + 1}`,
      items: [...selectedOwned],
      products: [...selectedProducts],
      occasion: "Everyday",
      season: "Any season",
      style: "Casual",
      scheduledDate: "",
      favorite: false,
      hairstyle: hairstyleRecommendation,
      savedAt: new Date().toISOString(),
    }, ...current]);
    notify("Look saved to your outfits.");
  }

  function restoreLook(look) {
    setSelectedOwned(look.items);
    setSelectedProducts(look.products);
    setEditingLookId(look.id);
    setHairstyleRecommendation(look.hairstyle || "");
    setActivePage("Outfit Studio");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function generateOutfitPreview() {
    const selectedItems = [...wardrobeItems.filter((item) => selectedOwned.includes(item.id)), ...products.filter((item) => selectedProducts.includes(item.id))]
      .map((item) => ({
        name: item.name,
        brand: item.brand || "",
        category: item.category || "",
        photo: item.photo || "",
      }));
    if (!selectedItems.length) {
      notify("Choose at least one garment before generating a preview.");
      return;
    }
    setGeneratingPreview(true);
    try {
      const apiUrl = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
      const response = await fetch(`${apiUrl}/api/outfit-preview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile_photo: activeProfile.photos?.front || "",
          occasion: "Everyday",
          items: selectedItems,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.detail || "Preview generation failed.");
      setOutfitPreviewUrl(payload.image_url);
      notify(`Outfit preview generated with ${payload.provider}.`);
    } catch (error) {
      notify(error.message || "The preview provider could not be reached.");
    } finally {
      setGeneratingPreview(false);
    }
  }

  function updateLook(id, details) {
    setSavedLooks((current) => current.map((look) => look.id === id ? { ...look, ...details, updatedAt: new Date().toISOString() } : look));
  }

  function createProfile(name) {
    if (profiles.some((profile) => profile.name.toLowerCase() === name.trim().toLowerCase())) {
      notify("A profile with that name already exists.");
      return;
    }
    const profile = {
      id: `profile-${Date.now()}`,
      name,
      height: "168",
      size: "M",
      unit: "cm",
      fitPreference: "regular",
      brandSizes: {},
      measurements: { chest: "", waist: "", hips: "", shoulders: "", inseam: "" },
      photos: {},
    };
    setProfiles((current) => [...current, profile]);
    setActiveProfileId(profile.id);
    notify(`${name}’s profile is ready.`);
  }

  function removeProfile(id) {
    const remaining = profiles.filter((profile) => profile.id !== id);
    if (!remaining.length) {
      notify("Keep at least one profile in your style studio.");
      return;
    }
    setProfiles(remaining);
    if (activeProfileId === id) setActiveProfileId(remaining[0].id);
    notify("Profile removed.");
  }

  function updateProfile(id, details) {
    setProfiles((current) => current.map((profile) => profile.id === id ? { ...profile, ...details } : profile));
    notify("Profile details updated.");
  }

  function renderPage() {
    switch (activePage) {
      case "My Profile":
        return <MyProfile profiles={profiles} activeProfile={activeProfile} onSelect={setActiveProfileId} onCreate={createProfile} onUpdate={updateProfile} onRemove={removeProfile} />;
      case "My Wardrobe":
        return <MyWardrobe items={wardrobeItems} savedLooks={savedLooks} onAddItem={addWardrobeItem} onUpdateItem={updateWardrobeItem} onToggleFavorite={toggleWardrobeFavorite} onRemoveItem={(id) => { setWardrobeItems((current) => current.filter((item) => item.id !== id)); setSelectedOwned((current) => current.filter((itemId) => itemId !== id)); notify("Piece removed from your wardrobe."); }} onOpenShopping={() => setActivePage("Shopping")} onNotify={notify} />;
      case "Shopping":
        return <Shopping products={products} wardrobeItems={wardrobeItems} savedLooks={savedLooks} activeProfile={activeProfile} onImport={addProduct} onUpdateProduct={updateProduct} onUpdateProfile={updateProfile} onRemoveProduct={removeProduct} onTryOn={tryProduct} onNotify={notify} />;
      case "Outfit Studio":
        return <OutfitStudio wardrobeItems={wardrobeItems} products={products} selectedOwned={selectedOwned} selectedProducts={selectedProducts} onToggleOwned={(id) => toggleSelection(setSelectedOwned, id)} onToggleProduct={(id) => toggleSelection(setSelectedProducts, id)} onSave={saveLook} onGeneratePreview={generateOutfitPreview} previewUrl={outfitPreviewUrl} generatingPreview={generatingPreview} onNotify={notify} onOpenShopping={() => setActivePage("Shopping")} />;
      case "Outfits":
        return <Outfits looks={savedLooks} wardrobeItems={wardrobeItems} products={products} onRestore={restoreLook} onUpdateLook={updateLook} onDelete={(id) => { setSavedLooks((current) => current.filter((look) => look.id !== id)); notify("Look removed from your outfits."); }} onNewLook={() => { setEditingLookId(null); setSelectedOwned([]); setSelectedProducts([]); setActivePage("Outfit Studio"); }} />;
      case "AI Stylist":
        return <AIStylist wardrobeItems={wardrobeItems} profilePhoto={activeProfile.photos?.front || ""} onOpenStudio={() => setActivePage("Outfit Studio")} onNotify={notify} onSaveOutfit={(look) => {
          setSavedLooks((current) => [look, ...current]);
          notify("AI outfit saved to your outfits.");
        }} />;
      case "Settings":
        return <Settings profiles={profiles} activeProfileId={activeProfileId} onAddProfile={createProfile} onRemoveProfile={removeProfile} onNotify={notify} />;
      case "Dashboard":
      default:
        return <Dashboard wardrobeItems={wardrobeItems} savedLooks={savedLooks} products={products} onNavigate={setActivePage} onRestoreLook={restoreLook} onTryProduct={tryProduct} />;
    }
  }

  return <div className="app-shell">
    <header className="site-header">
      <div className="header-main">
        <button className="brand" onClick={() => setActivePage("Dashboard")} aria-label="MirrorMe dashboard"><span className="brand-mark"><Icon name="sparkle" size={25} /></span><span>MirrorMe</span></button>
        <div className="profile-control"><span className="profile-avatar">{activeProfile.name.charAt(0).toUpperCase()}</span><select aria-label="Active profile" value={activeProfileId} onChange={(event) => setActiveProfileId(event.target.value)}>{profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.name}</option>)}</select><Icon name="chevron" size={16} /></div>
      </div>
      <nav className="main-nav" aria-label="Main navigation">{pageNavigation.map((page) => <button key={page.name} className={`nav-link ${activePage === page.name ? "active" : ""}`} aria-current={activePage === page.name ? "page" : undefined} onClick={() => { setActivePage(page.name); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Icon name={page.icon} size={16} /><span>{page.name}</span></button>)}</nav>
    </header>
    <main>
      <section className="intro"><div><div className="eyebrow"><Icon name="sparkle" size={17} /> PERSONAL STYLE STUDIO</div><h1>{title}</h1><p>{description}</p></div>{activePage !== "Outfit Studio" && <button className="button button-primary setup-button" onClick={() => { setActivePage("Outfit Studio"); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Icon name="sparkle" size={17} /> Open Outfit Studio</button>}</section>
      {renderPage()}
    </main>
    <footer className="site-footer"><span className="footer-brand"><span className="mini-mark"><Icon name="sparkle" size={15} /></span> MirrorMe</span><span>Your personal style studio</span><span>Demo data stays in this tab until refresh.</span></footer>
    {notice && <div className="toast" role="status"><span className="toast-check"><Icon name="check" size={15} /></span>{notice}</div>}
    <button className="help-button" aria-label="Help" onClick={() => notify("Explore your pages from the navigation. Your style studio is here whenever you need it.")}>?</button>
  </div>;
}

export default App;
