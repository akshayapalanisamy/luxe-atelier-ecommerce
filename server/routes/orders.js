// server/routes/orders.js
const express = require("express");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { protect, restrictTo } = require("../middleware/auth");

const router = express.Router();

// ── POST /api/orders ── Authenticated: place an order
router.post("/", protect, async (req, res) => {
  try {
    const { items, shipping, paymentMethod } = req.body;
    if (!items || items.length === 0)
      return res.status(400).json({ message: "No items in order." });

    // Validate stock & build enriched items
    const enrichedItems = [];
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) return res.status(404).json({ message: `Product ${item.productId} not found.` });
      if (product.stock < item.quantity)
        return res.status(400).json({ message: `Insufficient stock for ${product.name}.` });

      enrichedItems.push({
        product: product._id,
        name:    product.name,
        image:   product.image,
        price:   product.price,
        quantity: item.quantity,
      });

      // Deduct stock
      product.stock -= item.quantity;
      await product.save();
    }

    const subtotal     = enrichedItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const shippingCost = subtotal >= 500 ? 0 : 25;
    const total        = subtotal + shippingCost;

    const order = await Order.create({
      user: req.user._id,
      items: enrichedItems,
      shipping,
      paymentMethod: paymentMethod || "card",
      subtotal,
      shippingCost,
      total,
      paidAt: new Date(),
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/orders/my ── Authenticated: current user's orders
router.get("/my", protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate("items.product", "name image category")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/orders ── Admin: all orders
router.get("/", protect, restrictTo("admin"), async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = status ? { status } : {};
    const skip = (Number(page) - 1) * Number(limit);

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate("user", "name email avatar")
        .populate("items.product", "name image")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Order.countDocuments(query),
    ]);
    res.json({ orders, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/orders/:id ── Authenticated: single order (own or admin)
router.get("/:id", protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("user", "name email")
      .populate("items.product", "name image category");

    if (!order) return res.status(404).json({ message: "Order not found." });
    if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== "admin")
      return res.status(403).json({ message: "Access denied." });

    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── PATCH /api/orders/:id/status ── Admin: update order status
router.patch("/:id/status", protect, restrictTo("admin"), async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });

    order.status = status;
    if (status === "Delivered") order.deliveredAt = new Date();
    if (status === "Cancelled") {
      // Restore stock on cancellation
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
      }
    }
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ── GET /api/orders/admin/stats ── Admin: dashboard stats
router.get("/admin/stats", protect, restrictTo("admin"), async (req, res) => {
  try {
    const [totalOrders, revenue, byStatus, recentOrders] = await Promise.all([
      Order.countDocuments(),
      Order.aggregate([
        { $match: { status: { $ne: "Cancelled" } } },
        { $group: { _id: null, total: { $sum: "$total" }, avg: { $avg: "$total" } } },
      ]),
      Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Order.find().sort({ createdAt: -1 }).limit(5).populate("user", "name"),
    ]);

    res.json({
      totalOrders,
      totalRevenue: revenue[0]?.total || 0,
      avgOrder:     revenue[0]?.avg || 0,
      byStatus,
      recentOrders,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
