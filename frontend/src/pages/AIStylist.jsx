import React, { useState } from "react";
import { Button, Icon, SectionHeading } from "../components/Ui.jsx";

const hairstyleIdeas = [
  { name: "Soft waves", detail: "Relaxed texture for an easy, polished feel.", emoji: "〰️" },
  { name: "Sleek low bun", detail: "A clean silhouette that lets your outfit shine.", emoji: "🪮" },
  { name: "Natural volume", detail: "Keep it soft, lively, and effortlessly you.", emoji: "✨" },
];

export default function AIStylist({ wardrobeItems, selectedCount, onOpenStudio, onSaveHairstyle, onNotify }) {
  const [selectedHair, setSelectedHair] = useState("Soft waves");
  const [savedIdea, setSavedIdea] = useState(false);
  const anchorItem = wardrobeItems.find((item) => item.category === "Outerwear") || wardrobeItems[0];
  return <div className="page-content">
    <section className="stylist-welcome"><span className="stylist-welcome-icon"><Icon name="stylist" size={25} /></span><span className="section-kicker">A PERSONAL NOTE FROM YOUR STYLIST</span><h2>Let’s make getting dressed<br />feel a little more you.</h2><p>Your ideas are inspired by your wardrobe and preferences. You’re always the final say.</p></section>
    <div className="stylist-grid">
      <section className="panel stylist-advice"><SectionHeading title="Your outfit idea" subtitle="A thoughtful starting point for today." action={<span className="ai-label"><Icon name="sparkle" size={14} /> STYLE SUGGESTION</span>} />
        <div className="style-recipe"><div className={`recipe-illustration item-art ${anchorItem.tone}`}><span className="item-emoji">{anchorItem.emoji}</span><span className="recipe-plus">+</span><span className="recipe-mini">👖</span></div><div><span className="section-kicker">EASY LAYERS</span><h3>Start with your {anchorItem.name.toLowerCase()}.</h3><p>Pair it with your straight jeans and a simple top. Add a clean sneaker to keep the look relaxed and balanced.</p><span className="recipe-tags"><span>Everyday</span><span>From your wardrobe</span></span></div></div>
        <div className="stylist-advice-actions"><Button variant="primary" onClick={onOpenStudio}>Try this combination <Icon name="arrow" size={15} /></Button><Button onClick={() => { setSavedIdea((current) => !current); onNotify(savedIdea ? "Suggestion removed." : "Suggestion saved to your ideas."); }}><Icon name={savedIdea ? "check" : "heart"} size={15} /> {savedIdea ? "Saved idea" : "Save idea"}</Button></div>
      </section>
      <section className="panel hairstyle-panel"><SectionHeading title="Hair, your way" subtitle="Hairstyle ideas to finish the look." />
        <div className="hairstyle-list">{hairstyleIdeas.map((idea) => <button className={`hairstyle-option ${selectedHair === idea.name ? "hairstyle-selected" : ""}`} key={idea.name} onClick={() => setSelectedHair(idea.name)}><span className="hairstyle-emoji">{idea.emoji}</span><span><strong>{idea.name}</strong><small>{idea.detail}</small></span>{selectedHair === idea.name && <Icon name="check" size={16} />}</button>)}</div>
        <Button onClick={() => { onSaveHairstyle(selectedHair); onNotify(`${selectedHair} saved for your next outfit.`); }}><Icon name="heart" size={15} /> Save hairstyle idea</Button>
      </section>
    </div>
    <div className="stylist-disclaimer"><Icon name="lock" size={15} /><span>Styling ideas are optional inspiration, not body or beauty rules. Your profile details stay private.</span><span>{selectedCount} pieces in your current look</span></div>
  </div>;
}
