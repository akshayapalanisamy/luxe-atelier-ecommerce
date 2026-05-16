// server/seed.js — run once to populate DB: node server/seed.js
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");
const Product = require("./models/Product");

const PRODUCTS = [
  { name:"Obsidian Timepiece", category:"Watches", price:4200, stock:8, image:"⌚", description:"Hand-crafted Swiss movement, sapphire crystal glass with midnight obsidian dial.", badge:"Bestseller", rating:4.9, numReviews:128 },
  { name:"Velvet Noir Bag", category:"Accessories", price:1850, stock:12, image:"👜", description:"Italian full-grain leather with 24k gold hardware. A statement of timeless luxury.", badge:"New", rating:4.8, numReviews:94 },
  { name:"Cashmere Cloud Coat", category:"Apparel", price:2900, stock:5, image:"🧥", description:"Pure Mongolian cashmere, double-faced, structured silhouette. Warmth meets sculpture.", badge:"", rating:4.9, numReviews:77 },
  { name:"Amber Oud Parfum", category:"Fragrance", price:680, stock:24, image:"🪔", description:"Rare Laotian oud wood blended with Madagascan vanilla. 60ml, 30% concentration.", badge:"Exclusive", rating:5.0, numReviews:203 },
  { name:"Diamond Stud Set", category:"Jewelry", price:7800, stock:3, image:"💎", description:"1.2ct conflict-free diamonds, platinum setting. GIA certified. Arrives in silk box.", badge:"Limited", rating:4.9, numReviews:56 },
  { name:"Ebony Chess Set", category:"Lifestyle", price:1240, stock:7, image:"♟️", description:"Hand-carved Macassar ebony and boxwood. Tournament-weight pieces, brass inlaid board.", badge:"", rating:4.7, numReviews:41 },
  { name:"Silk Smoking Jacket", category:"Apparel", price:1680, stock:9, image:"🥼", description:"100% Charmeuse silk, contrast lapels, hand-rolled buttonholes. Atelier tailored.", badge:"New", rating:4.8, numReviews:63 },
  { name:"Crystal Decanter", category:"Lifestyle", price:890, stock:15, image:"🫙", description:"Lead-free Bohemian crystal, hand-cut floral motif. 750ml, gift-boxed.", badge:"", rating:4.6, numReviews:88 },
];

const USERS = [
  { name:"Admin User", email:"admin@luxe.com", password:"admin123", role:"admin", avatar:"AU" },
  { name:"Jane Doe",   email:"jane@luxe.com",  password:"jane123",  role:"user",  avatar:"JD" },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("🔗 Connected to MongoDB");

  await Promise.all([User.deleteMany(), Product.deleteMany()]);
  console.log("🗑  Cleared existing data");

  await User.create(USERS);
  await Product.insertMany(PRODUCTS);
  console.log(`✅ Seeded ${USERS.length} users and ${PRODUCTS.length} products`);

  await mongoose.disconnect();
  console.log("✔  Done");
}

seed().catch(err => { console.error(err); process.exit(1); });
