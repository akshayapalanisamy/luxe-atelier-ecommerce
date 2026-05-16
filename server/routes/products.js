// server/routes/products.js
const express = require("express");
const Product = require("../models/Product");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

// ── GET /api/products ── Public: list with filter/sort/search
router.get("/", async (req, res) => {
  try {
    const { category, search, sort, page = 1, limit = 20 } = req.query;
    const query = { isActive: true };

    if (category && category !== "All") query.category = category;
    if (search) query.$or = [
      { name: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
      { category: { $regex: search, $options: "i" } },
    ];

    const sortMap = {
      "price-asc":  { price:  1 },
      "price-desc": { price: -1 },
      "rating":     { rating: -1 },
      "newest":     { createdAt: -1 },
      "featured":   { numReviews: -1 },
    };
    const sortObj = sortMap[sort] || { createdAt: -1 };

    const skip = (Number(page) - 1) * Number(limit);
    const [products, total] = await Promise.all([
      Product.find(query).sort(sortObj).skip(skip).limit(Number(limit)),
      Product.countDocuments(query),
    ]);

    res.json({ products, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/products/:id ── Public
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/products ── Admin only
router.post("/", protect, restrictTo("admin"), async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ── PUT /api/products/:id ── Admin only
router.put("/:id", protect, restrictTo("admin"), async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ── DELETE /api/products/:id ── Admin only (soft delete)
router.delete("/:id", protect, restrictTo("admin"), async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json({ message: "Product removed from catalog." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/products/:id/reviews ── Authenticated users
router.post("/:id/reviews", protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found." });

    const alreadyReviewed = product.reviews.find(r => r.user.toString() === req.user._id.toString());
    if (alreadyReviewed) return res.status(400).json({ message: "You have already reviewed this product." });

    product.reviews.push({ user: req.user._id, name: req.user.name, rating: Number(rating), comment });
    product.updateRating();
    await product.save();
    res.status(201).json({ message: "Review added." });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
