import React from "react";

const iconPaths = {
  dashboard: <><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="5" rx="2" /><rect x="13" y="10" width="8" height="11" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M5 21v-2a7 7 0 0 1 14 0v2" /></>,
  wardrobe: <><path d="m16 4 5 3-2 5-3-1v10H8V11l-3 1-2-5 5-3a4 4 0 0 0 8 0Z" /></>,
  shopping: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
  sparkle: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1L19 14Z" /></>,
  outfits: <><path d="M12 3v18M3 12h18" /><path d="M5 5h4v4H5zM15 15h4v4h-4z" /></>,
  stylist: <><path d="M12 3a7 7 0 0 0-4 12.7V19h8v-3.3A7 7 0 0 0 12 3Z" /><path d="M9 22h6M10 16h4" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.7Z" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
  heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
  check: <path d="m5 12 4 4L19 6" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  upload: <><path d="M12 16V4M7 9l5-5 5 5M4 20h16" /></>,
  link: <><path d="M10 13a5 5 0 0 0 7.1 0l3-3A5 5 0 0 0 13 2.9l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 11 21.1l1.7-1.7" /></>,
  trash: <><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /><path d="M10 11v5M14 11v5" /></>,
  refresh: <><path d="M20 7v5h-5" /><path d="M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" /></>,
  close: <><path d="m18 6-12 12M6 6l12 12" /></>,
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4L16.5 3.5Z" /></>,
  chevron: <path d="m7 10 5 5 5-5" />,
  camera: <><path d="M14 5 12.5 3h-5L6 5H3v15h18V5h-7Z" /><circle cx="12" cy="12" r="3.5" /></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  people: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
};

export function Icon({ name, size = 19, strokeWidth = 1.8 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">{iconPaths[name] || iconPaths.sparkle}</svg>;
}

export function Button({ children, variant = "secondary", className = "", ...props }) {
  return <button className={`button ${variant === "primary" ? "button-primary" : "button-secondary"} ${className}`} {...props}>{children}</button>;
}

export function SectionHeading({ title, subtitle, action }) {
  return <div className="panel-heading section-panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

export function GarmentArt({ item, className = "", selected }) {
  return <div className={`item-art ${item.tone || "sand"} ${className}`}>{item.photo ? <img className="item-photo" src={item.photo} alt="" /> : <span className="item-emoji" aria-hidden="true">{item.emoji || "👕"}</span>}{selected !== undefined && <span className="item-add-indicator"><Icon name={selected ? "check" : "plus"} size={15} /></span>}</div>;
}

export function ItemCard({ item, selected = false, onClick, actionLabel }) {
  const content = <><GarmentArt item={item} selected={onClick ? selected : undefined} /><span className="item-meta"><span className="item-name">{item.name}</span><span className="item-sub">{item.brand || "Your wardrobe"} <span>·</span> {item.category}</span></span></>;
  return onClick
    ? <button className={`item-card ${selected ? "item-selected" : ""}`} aria-pressed={selected} onClick={onClick}>{content}</button>
    : <article className="item-card">{content}{actionLabel}</article>;
}

export function EmptyState({ icon = "sparkle", title, description, action }) {
  return <div className="collection-empty"><span className="icon-tile"><Icon name={icon} size={22} /></span><h3>{title}</h3><p>{description}</p>{action}</div>;
}

export function StatCard({ label, value, detail, icon }) {
  return <article className="stat-card"><span className="stat-icon"><Icon name={icon} /></span><div><span className="stat-label">{label}</span><strong>{value}</strong><small>{detail}</small></div></article>;
}
