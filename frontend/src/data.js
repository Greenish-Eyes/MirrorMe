export const wardrobeSeed = [
  { id: "trench", name: "Classic Trench", brand: "Mango", size: "M", color: "Sand", category: "Outerwear", emoji: "🧥", tone: "sand", price: "$129" },
  { id: "tank", name: "Ribbed Tank", brand: "Uniqlo", size: "S", color: "Cream", category: "Tops", emoji: "👚", tone: "cream", price: "$24" },
  { id: "jeans", name: "Straight Jeans", brand: "Levi’s", size: "27", color: "Denim blue", category: "Bottoms", emoji: "👖", tone: "denim", price: "$98" },
  { id: "sneakers", name: "Retro Sneakers", brand: "New Balance", size: "38", color: "Pink", category: "Shoes", emoji: "👟", tone: "pink", price: "$110" },
  { id: "bag", name: "Shoulder Bag", brand: "COS", size: "One size", color: "Olive", category: "Accessories", emoji: "👜", tone: "olive", price: "$89" },
  { id: "blazer", name: "Tailored Blazer", brand: "Zara", size: "M", color: "Lilac", category: "Outerwear", emoji: "🥼", tone: "lilac", price: "$139" },
];

export const shoppingSeed = [
  { id: "product-knit", name: "Soft Knit Cardigan", brand: "Aritzia", category: "Tops", emoji: "🧶", tone: "cream", price: "$98", url: "" },
  { id: "product-skirt", name: "Pleated Midi Skirt", brand: "Sézane", category: "Bottoms", emoji: "👗", tone: "lilac", price: "$125", url: "" },
  { id: "product-coat", name: "Wool Blend Coat", brand: "COS", category: "Outerwear", emoji: "🧥", tone: "sand", price: "$250", url: "" },
  { id: "product-loafer", name: "Leather Loafers", brand: "Everlane", category: "Shoes", emoji: "👞", tone: "olive", price: "$145", url: "" },
];

export const profileSeed = [
  {
    id: "sofia",
    name: "Sofia",
    height: "168",
    size: "S",
    unit: "cm",
    measurements: { chest: "92", waist: "76", hips: "96", shoulders: "42", inseam: "78" },
    photos: {},
  },
  {
    id: "alex",
    name: "Alex",
    height: "173",
    size: "M",
    unit: "cm",
    measurements: { chest: "98", waist: "82", hips: "102", shoulders: "44", inseam: "82" },
    photos: {},
  },
];

export const wardrobeCategories = ["All", "Tops", "Bottoms", "Dresses", "Outerwear", "Shoes", "Accessories"];

export const pageNavigation = [
  { name: "Dashboard", icon: "dashboard" },
  { name: "My Profile", icon: "profile" },
  { name: "My Wardrobe", icon: "wardrobe" },
  { name: "Shopping", icon: "shopping" },
  { name: "Outfit Studio", icon: "sparkle" },
  { name: "Outfits", icon: "outfits" },
  { name: "AI Stylist", icon: "stylist" },
  { name: "Settings", icon: "settings" },
];

export const pageCopy = {
  Dashboard: ["Your style, at a glance", "A little inspiration, a few recent favorites, and plenty of ways to make your wardrobe feel new."],
  "My Profile": ["Your digital human", "Create and manage the profiles you use to make every try-on feel more like you."],
  "My Wardrobe": ["Your wardrobe", "Add the pieces you own, keep them organized, and bring them into your next look."],
  Shopping: ["Find something you love", "Import pieces from your favorite stores and see how they work with your wardrobe."],
  "Outfit Studio": ["Make it your look", "Bring together the pieces you own and the ones you’re thinking about."],
  Outfits: ["Your saved looks", "Browse the outfits you’ve made and bring any one of them back into the studio."],
  "AI Stylist": ["A stylist that gets your style", "Personalized outfit ideas and hairstyle inspiration, based on what you love."],
  Settings: ["Your MirrorMe settings", "Manage your account, privacy, and the people who share your style studio."],
};
