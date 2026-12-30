import React, { useMemo, useState } from "react";
import { Button, Icon, SectionHeading } from "../components/Ui.jsx";

const styleOptions = ["Casual", "Minimal", "Classic", "Edgy", "Romantic", "Sporty"];
const colorOptions = ["Cream", "Sand", "Denim blue", "Pink", "Olive", "Lilac", "Black", "White"];
const occasionOptions = ["Everyday", "Work", "Weekend", "Date night", "Event", "Travel"];
const weatherOptions = ["Warm", "Mild", "Cool", "Cold"];

function selectWardrobeItems(wardrobeItems, style, occasion, colors, weather, variation) {
  const pool = wardrobeItems.length ? wardrobeItems : [];
  const priority = occasion === "Work"
    ? ["Tops", "Bottoms", "Outerwear", "Shoes", "Accessories"]
    : occasion === "Date night" || occasion === "Event"
      ? ["Tops", "Bottoms", "Shoes", "Accessories", "Outerwear"]
      : ["Tops", "Bottoms", "Shoes", "Accessories", "Outerwear"];
  const scored = pool.map((item, index) => {
    const colorMatch = colors.includes(item.color) ? 4 : 0;
    const categoryBonus = priority.indexOf(item.category) >= 0
      ? priority.length - priority.indexOf(item.category)
      : 0;
    const styleBonus = style === "Minimal" && ["Cream", "Black", "White", "Sand"].includes(item.color) ? 3 : 0;
    const warmBonus = weather === "Cold" && item.category === "Outerwear" ? 5 : 0;
    const variationBonus = (index + variation) % 3 === 0 ? 2 : 0;
    return { item, score: colorMatch + categoryBonus + styleBonus + warmBonus + variationBonus };
  }).sort((a, b) => b.score - a.score);

  const selected = [];
  const usedCategories = new Set();
  for (const entry of scored) {
    if (selected.length >= 4) break;
    if (!usedCategories.has(entry.item.category) || selected.length < 2) {
      selected.push(entry.item);
      usedCategories.add(entry.item.category);
    }
  }
  return selected;
}

function missingPieces(items, weather) {
  const categories = new Set(items.map((item) => item.category));
  const missing = [];
  if (!categories.has("Tops")) missing.push("A versatile top");
  if (!categories.has("Bottoms") && !categories.has("Dresses")) missing.push("A flattering bottom");
  if (!categories.has("Shoes")) missing.push("Comfortable shoes");
  if (weather === "Cold" && !categories.has("Outerwear")) missing.push("A warm outer layer");
  if (!categories.has("Accessories")) missing.push("One finishing accessory");
  return missing.slice(0, 3);
}

export default function AIStylist({ wardrobeItems, onOpenStudio, onNotify, onSaveOutfit }) {
  const [styles, setStyles] = useState(["Casual"]);
  const [colors, setColors] = useState(["Cream"]);
  const [occasion, setOccasion] = useState("Everyday");
  const [weather, setWeather] = useState("Mild");
  const [variation, setVariation] = useState(0);
  const [recommendation, setRecommendation] = useState(null);

  const colorText = colors.join(", ");
  const selectedItems = useMemo(
    () => recommendation
      ? recommendation.items
      : selectWardrobeItems(wardrobeItems, styles[0], occasion, colors, weather, variation),
    [wardrobeItems, styles, occasion, colors, weather, variation, recommendation],
  );
  const missing = useMemo(
    () => missingPieces(selectedItems, weather),
    [selectedItems, weather],
  );

  function toggleChoice(value, choices, setter) {
    setter(choices.includes(value) ? choices.filter((choice) => choice !== value) : [...choices, value]);
  }

  function generate(nextVariation = variation) {
    const items = selectWardrobeItems(wardrobeItems, styles[0] || "Casual", occasion, colors, weather, nextVariation);
    setRecommendation({
      items,
      styles: [...styles],
      colors: [...colors],
      occasion,
      weather,
      variation: nextVariation,
      title: `${styles[0] || "Personal"} ${occasion.toLowerCase()} look`,
    });
  }

  function saveRecommendation() {
    if (!recommendation) {
      generate();
      onNotify("Create a recommendation, then save it to your outfits.");
      return;
    }
    onSaveOutfit({
      id: `ai-${Date.now()}`,
      name: recommendation.title,
      items: recommendation.items.map((item) => item.id),
      products: [],
      occasion: recommendation.occasion,
      season: recommendation.weather,
      style: recommendation.styles.join(", "),
      colors: recommendation.colors,
      scheduledDate: "",
      favorite: false,
      hairstyle: "",
      aiGenerated: true,
      explanation: `This ${recommendation.styles.join(" / ").toLowerCase()} combination balances ${recommendation.colors.join(" and ").toLowerCase()} with the practical needs of ${recommendation.occasion.toLowerCase()} and ${recommendation.weather.toLowerCase()} weather.`,
      missingPieces: missing,
      savedAt: new Date().toISOString(),
    });
  }

  const explanation = recommendation
    ? `The ${recommendation.styles.join(" / ").toLower()} pieces create a balanced palette while the mix of tops, bottoms, layers, and accessories keeps the ${recommendation.occasion.toLowerCase()} look practical for ${recommendation.weather.toLowerCase()} weather.`
    : "Choose your taste, colors, occasion, and weather to get a combination from the pieces already in your wardrobe.";

  return <div className="page-content">
    <section className="stylist-welcome">
      <span className="stylist-welcome-icon"><Icon name="stylist" size={25} /></span>
      <span className="section-kicker">YOUR PERSONAL STYLE BRIEF</span>
      <h2>Let’s build a look<br />around what feels like you.</h2>
      <p>Set a few preferences and get a combination, a clear styling explanation, and a useful list of pieces that would complete the outfit.</p>
    </section>

    <section className="panel stylist-preferences">
      <SectionHeading title="Tell your stylist" subtitle="Your preferences shape every recommendation." />
      <div className="preference-grid">
        <fieldset><legend>Fashion styles</legend><div className="choice-list">{styleOptions.map((style) => <button key={style} className={styles.includes(style) ? "choice-selected" : ""} onClick={() => toggleChoice(style, styles, setStyles)}>{style}</button>)}</div></fieldset>
        <fieldset><legend>Preferred colors</legend><div className="choice-list">{colorOptions.map((color) => <button key={color} className={colors.includes(color) ? "choice-selected" : ""} onClick={() => toggleChoice(color, colors, setColors)}>{color}</button>)}</div></fieldset>
        <label className="preference-field">Occasion<select value={occasion} onChange={(event) => setOccasion(event.target.value)}>{occasionOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label className="preference-field">Weather<select value={weather} onChange={(event) => setWeather(event.target.value)}>{weatherOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
      </div>
      <div className="stylist-preference-actions">
        <Button variant="primary" onClick={() => generate(variation)}><Icon name="sparkle" size={15} /> Generate outfit</Button>
        <span>{styles.length} style{styles.length === 1 ? "" : "s"} · {colors.length} color{colors.length === 1 ? "" : "s"} · {occasion} · {weather}</span>
      </div>
    </section>

    <div className="stylist-grid">
      <section className="panel stylist-advice">
        <SectionHeading title={recommendation ? recommendation.title : "Your outfit idea"} subtitle={recommendation ? "AI-generated from your wardrobe." : "Your wardrobe combination will appear here."} action={<span className="ai-label"><Icon name="sparkle" size={14} /> STYLE SUGGESTION</span>} />
        {recommendation ? <div className="ai-outfit-pieces">{selectedItems.map((item) => <div key={item.id} className={`ai-outfit-piece item-art ${item.tone}`}><span className="item-emoji">{item.emoji}</span><strong>{item.name}</strong><small>{item.category} · {item.color}</small></div>)}</div> : <div className="ai-outfit-empty"><Icon name="wardrobe" size={28} /><p>Generate an outfit to combine pieces already in your wardrobe.</p></div>}
        <div className="styling-explanation"><span className="section-kicker">WHY THIS WORKS</span><p>{explanation}</p></div>
        <div className="stylist-advice-actions">
          <Button variant="primary" onClick={() => { generate(variation + 1); setVariation((current) => current + 1); }} disabled={!wardrobeItems.length}><Icon name="sparkle" size={15} /> Another look</Button>
          <Button onClick={saveRecommendation} disabled={!recommendation}><Icon name="heart" size={15} /> Save outfit</Button>
          <Button onClick={onOpenStudio}>Open in studio</Button>
        </div>
      </section>

      <section className="panel missing-pieces-panel">
        <SectionHeading title="Complete the look" subtitle="Useful gaps in your current wardrobe." />
        {missing.length ? <div className="missing-piece-list">{missing.map((piece) => <div key={piece}><span><Icon name="sparkle" size={14} /></span><div><strong>{piece}</strong><small>Would make this combination more versatile.</small></div></div>)}</div> : <p className="missing-piece-empty">Your selected pieces cover the main outfit categories.</p>}
        <div className="preference-summary"><strong>Your current brief</strong><span>{colorText || "Any color"} · {occasion} · {weather}</span></div>
      </section>
    </div>
  </div>;
}
