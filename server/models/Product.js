// server/models/Product.js
const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    user:    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name:    { type: String, required: true },
    rating:  { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true, trim: true },
    description: { type: String, required: true },
    price:       { type: Number, required: true, min: 0 },
    category:    { type: String, required: true, enum: ["Watches","Accessories","Apparel","Fragrance","Jewelry","Lifestyle"] },
    stock:       { type: Number, required: true, default: 0, min: 0 },
    image:       { type: String, default: "✨" },   // emoji or URL
    badge:       { type: String, default: "" },
    rating:      { type: Number, default: 0 },
    numReviews:  { type: Number, default: 0 },
    reviews:     [reviewSchema],
    isActive:    { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Recompute rating average after each save
productSchema.methods.updateRating = function () {
  if (this.reviews.length === 0) { this.rating = 0; this.numReviews = 0; return; }
  this.numReviews = this.reviews.length;
  this.rating = this.reviews.reduce((acc, r) => acc + r.rating, 0) / this.reviews.length;
};

module.exports = mongoose.model("Product", productSchema);
