// src/App.js
import { useState, useEffect, useRef, useCallback } from "react";
import { authApi, productApi, orderApi, userApi } from "./api";

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(n);

function useLocalStorage(key, initial) {
  const [val, setVal] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : initial; } catch { return initial; }
  });
  const set = (v) => { const next = typeof v === "function" ? v(val) : v; setVal(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch {} };
  return [val, set];
}

const STATUS_COLORS = { Delivered:"#16a34a", Shipped:"#d97706", Processing:"#2563eb", Cancelled:"#dc2626" };
const CATEGORIES = ["All","Watches","Accessories","Apparel","Fragrance","Jewelry","Lifestyle"];

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser]     = useState(null);
  const [token, setToken]   = useLocalStorage("luxe_token", null);
  const [page, setPage]     = useState("shop");
  const [cart, setCart]     = useLocalStorage("luxe_cart", []);
  const [toast, setToast]   = useState(null);
  const [loading, setLoading] = useState(true);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  // Restore session on mount
  useEffect(() => {
    if (!token) { setLoading(false); return; }
    authApi.me().then(data => { setUser(data.user); }).catch(() => { setToken(null); }).finally(() => setLoading(false));
  }, []); // eslint-disable-line

  const login = async (email, password) => {
    const data = await authApi.login(email, password);
    setToken(data.token);
    setUser(data.user);
    showToast(`Welcome back, ${data.user.name.split(" ")[0]}!`);
  };

  const logout = () => { setToken(null); setUser(null); setPage("shop"); showToast("Signed out successfully"); };

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(i => i._id === product._id);
      if (existing) return prev.map(i => i._id === product._id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...product, qty: 1 }];
    });
    showToast(`${product.name} added to cart`);
  };

  const removeFromCart = (id) => setCart(prev => prev.filter(i => i._id !== id));
  const updateQty = (id, qty) => {
    if (qty < 1) return removeFromCart(id);
    setCart(prev => prev.map(i => i._id === id ? { ...i, qty } : i));
  };
  const clearCart = () => setCart([]);

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartTotal = cart.reduce((s, i) => s + i.price * i.qty, 0);

  if (loading) return (
    <div style={{ minHeight:"100vh", background:"#0a0906", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ fontFamily:"'Cormorant Garamond',Georgia,serif", fontSize:40, color:"#c9a96e", letterSpacing:12, animation:"pulse 1.5s ease-in-out infinite" }}>LUXE</div>
      <style>{`@keyframes pulse{0%,100%{opacity:.4}50%{opacity:1}}`}</style>
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", background:"#0a0906", fontFamily:"'Georgia','Times New Roman',serif", color:"#e8e3da" }}>
      <GlobalStyles />
      <Nav user={user} page={page} setPage={setPage} cartCount={cartCount} logout={logout} />
      {toast && <Toast toast={toast} />}
      <main>
        {page==="shop"   && <ShopPage addToCart={addToCart} showToast={showToast} setPage={setPage} />}
        {page==="cart"   && <CartPage cart={cart} removeFromCart={removeFromCart} updateQty={updateQty} cartTotal={cartTotal} clearCart={clearCart} user={user} setPage={setPage} showToast={showToast} />}
        {page==="login"  && <LoginPage login={login} setPage={setPage} />}
        {page==="orders" && <OrdersPage user={user} setPage={setPage} />}
        {page==="admin"  && user?.role==="admin" && <AdminPage showToast={showToast} />}
        {page==="about"  && <AboutPage />}
      </main>
    </div>
  );
}

// ─── GLOBAL STYLES ─────────────────────────────────────────────────────────────
function GlobalStyles() {
  return (
    <style>{`
      *{box-sizing:border-box;margin:0;padding:0;}
      ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#0a0906}::-webkit-scrollbar-thumb{background:#8b7355;border-radius:2px}
      .serif{font-family:'Cormorant Garamond',Georgia,serif}
      .sans{font-family:'Jost',sans-serif}
      .btn-gold{background:linear-gradient(135deg,#c9a96e 0%,#e8d5a3 50%,#c9a96e 100%);color:#0a0906;border:none;cursor:pointer;font-family:'Jost',sans-serif;font-weight:500;letter-spacing:2px;text-transform:uppercase;font-size:11px;transition:all 0.4s cubic-bezier(.25,.46,.45,.94)}
      .btn-gold:hover{transform:translateY(-1px);box-shadow:0 8px 30px rgba(201,169,110,.4);filter:brightness(1.1)}
      .btn-gold:disabled{opacity:.5;cursor:not-allowed;transform:none}
      .btn-ghost{background:transparent;color:#c9a96e;border:1px solid #c9a96e;cursor:pointer;font-family:'Jost',sans-serif;font-weight:300;letter-spacing:2px;text-transform:uppercase;font-size:11px;transition:all .3s ease}
      .btn-ghost:hover{background:#c9a96e;color:#0a0906}
      .card-hover{transition:all .5s cubic-bezier(.25,.46,.45,.94)}
      .card-hover:hover{transform:translateY(-8px);box-shadow:0 32px 64px rgba(0,0,0,.6),0 0 0 1px rgba(201,169,110,.15)}
      .nav-link{font-family:'Jost',sans-serif;font-weight:300;letter-spacing:3px;text-transform:uppercase;font-size:11px;color:#a89880;cursor:pointer;transition:color .3s;border:none;background:transparent;padding:4px 0}
      .nav-link:hover,.nav-link.active{color:#c9a96e}
      .input-luxe{background:rgba(255,255,255,.04);border:1px solid rgba(201,169,110,.2);color:#e8e3da;font-family:'Jost',sans-serif;font-size:13px;font-weight:300;padding:14px 18px;width:100%;outline:none;transition:border-color .3s,background .3s}
      .input-luxe:focus{border-color:#c9a96e;background:rgba(255,255,255,.06)}
      .input-luxe::placeholder{color:#6b6050}
      .pill{display:inline-block;padding:2px 10px;font-size:9px;font-family:'Jost',sans-serif;font-weight:500;letter-spacing:2px;text-transform:uppercase;border-radius:2px}
      .divider{height:1px;background:linear-gradient(90deg,transparent,rgba(201,169,110,.4),transparent)}
      .fade-in{animation:fadeUp .6s ease forwards}
      @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
      .toast-enter{animation:toastIn .4s cubic-bezier(.34,1.56,.64,1) forwards}
      @keyframes toastIn{from{transform:translateX(120%);opacity:0}to{transform:translateX(0);opacity:1}}
      .shimmer{background:linear-gradient(90deg,rgba(201,169,110,0) 0%,rgba(201,169,110,.08) 50%,rgba(201,169,110,0) 100%);background-size:200% 100%;animation:shimmer 3s infinite}
      @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
      @keyframes marquee{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
      .star{color:#c9a96e;font-size:11px}
      .tag{display:inline-block;font-family:'Jost',sans-serif;font-size:10px;font-weight:400;letter-spacing:2px;text-transform:uppercase;color:#8b7355;background:rgba(139,115,85,.1);border:1px solid rgba(139,115,85,.25);padding:3px 10px;margin:3px 4px 3px 0;border-radius:2px;cursor:pointer;transition:all .2s}
      .tag.active,.tag:hover{color:#c9a96e;background:rgba(201,169,110,.1);border-color:rgba(201,169,110,.4)}
      table{width:100%;border-collapse:collapse}
      th{font-family:'Jost',sans-serif;font-size:9px;font-weight:500;letter-spacing:3px;text-transform:uppercase;color:#6b6050;padding:10px 16px;border-bottom:1px solid rgba(201,169,110,.15);text-align:left}
      td{font-family:'Jost',sans-serif;font-size:13px;font-weight:300;color:#c8bfb0;padding:16px;border-bottom:1px solid rgba(255,255,255,.04);vertical-align:middle}
      tr:hover td{background:rgba(255,255,255,.02)}
      .admin-stat{background:rgba(255,255,255,.03);border:1px solid rgba(201,169,110,.1);padding:24px;position:relative;overflow:hidden}
      .admin-stat::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,#c9a96e,#e8d5a3)}
      .qty-btn{background:rgba(255,255,255,.05);border:1px solid rgba(201,169,110,.2);color:#c9a96e;width:30px;height:30px;cursor:pointer;font-size:16px;display:flex;align-items:center;justify-content:center;transition:all .2s}
      .qty-btn:hover{background:rgba(201,169,110,.15)}
      select option{background:#1a1410;color:#e8e3da}
    `}</style>
  );
}

// ─── NAV ──────────────────────────────────────────────────────────────────────
function Nav({ user, page, setPage, cartCount, logout }) {
  return (
    <nav style={{ position:"sticky", top:0, zIndex:100, background:"rgba(10,9,6,.95)", backdropFilter:"blur(20px)", borderBottom:"1px solid rgba(201,169,110,.12)", padding:"0 40px" }}>
      <div style={{ maxWidth:1400, margin:"0 auto", display:"flex", alignItems:"center", justifyContent:"space-between", height:72 }}>
        <div style={{ cursor:"pointer" }} onClick={() => setPage("shop")}>
          <div className="serif" style={{ fontSize:22, fontWeight:300, letterSpacing:8, color:"#c9a96e", lineHeight:1 }}>LUXE</div>
          <div className="sans" style={{ fontSize:8, letterSpacing:6, color:"#6b6050", textTransform:"uppercase", marginTop:2 }}>Atelier</div>
        </div>
        <div style={{ display:"flex", gap:36, alignItems:"center" }}>
          {["shop","about"].map(p => <button key={p} className={`nav-link ${page===p?"active":""}`} onClick={() => setPage(p)}>{p}</button>)}
          {user && <button className={`nav-link ${page==="orders"?"active":""}`} onClick={() => setPage("orders")}>Orders</button>}
          {user?.role==="admin" && <button className={`nav-link ${page==="admin"?"active":""}`} onClick={() => setPage("admin")}>Admin</button>}
        </div>
        <div style={{ display:"flex", gap:20, alignItems:"center" }}>
          <button className="nav-link" onClick={() => setPage("cart")} style={{ position:"relative" }}>
            Cart
            {cartCount > 0 && <span style={{ position:"absolute", top:-8, right:-14, background:"#c9a96e", color:"#0a0906", borderRadius:"50%", width:18, height:18, fontSize:10, display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"Jost,sans-serif", fontWeight:500 }}>{cartCount}</span>}
          </button>
          {user
            ? <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <div style={{ width:34, height:34, borderRadius:"50%", background:"linear-gradient(135deg,#8b7355,#c9a96e)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontFamily:"Jost,sans-serif", fontWeight:500, color:"#0a0906" }}>{user.avatar || user.name?.[0]}</div>
                <button className="btn-ghost" style={{ padding:"7px 16px" }} onClick={logout}>Exit</button>
              </div>
            : <button className="btn-gold" style={{ padding:"10px 24px" }} onClick={() => setPage("login")}>Sign In</button>
          }
        </div>
      </div>
    </nav>
  );
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
function Toast({ toast }) {
  return (
    <div className="toast-enter" style={{ position:"fixed", top:90, right:30, zIndex:999, background:toast.type==="error"?"#3d1a1a":"#1a2e1a", border:`1px solid ${toast.type==="error"?"#8b2525":"#2d6b2d"}`, padding:"14px 24px", fontFamily:"Jost,sans-serif", fontSize:13, fontWeight:300, color:toast.type==="error"?"#f09090":"#90d090", letterSpacing:1, maxWidth:320, boxShadow:"0 20px 60px rgba(0,0,0,.5)" }}>
      {toast.msg}
    </div>
  );
}

// ─── SHOP PAGE ────────────────────────────────────────────────────────────────
function ShopPage({ addToCart, showToast, setPage }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [category, setCategory] = useState("All");
  const [search, setSearch]     = useState("");
  const [sort, setSort]         = useState("featured");
  const [hoveredId, setHoveredId] = useState(null);
  const heroRef = useRef(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 50 };
      if (category !== "All") params.category = category;
      if (search) params.search = search;
      if (sort)   params.sort   = sort;
      const data = await productApi.list(params);
      setProducts(data.products || []);
    } catch {
      // Fallback to mock data if API unavailable
      setProducts(MOCK_PRODUCTS.filter(p =>
        (category === "All" || p.category === category) &&
        (!search || p.name.toLowerCase().includes(search.toLowerCase()))
      ));
    }
    setLoading(false);
  }, [category, search, sort]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const fn = () => { el.style.transform = `translateY(${window.scrollY * 0.3}px)`; };
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <div>
      {/* HERO */}
      <div style={{ position:"relative", height:580, overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center" }}>
        <div ref={heroRef} style={{ position:"absolute", inset:0, background:"radial-gradient(ellipse 120% 80% at 50% 60%,rgba(201,169,110,.08) 0%,transparent 70%),linear-gradient(180deg,#0a0906 0%,#12100b 50%,#0a0906 100%)" }} />
        <div style={{ position:"absolute", inset:0, backgroundImage:"repeating-linear-gradient(0deg,transparent,transparent 79px,rgba(201,169,110,.04) 80px),repeating-linear-gradient(90deg,transparent,transparent 79px,rgba(201,169,110,.04) 80px)" }} />
        <div style={{ position:"relative", textAlign:"center", padding:"0 24px", animation:"fadeUp 1s ease 0.2s both" }}>
          <div className="sans" style={{ fontSize:10, letterSpacing:8, color:"#8b7355", textTransform:"uppercase", marginBottom:24 }}>Est. MMXIX · Paris · London · New York</div>
          <h1 className="serif" style={{ fontSize:"clamp(56px,8vw,110px)", fontWeight:300, lineHeight:1, color:"#e8e3da", letterSpacing:4, marginBottom:28 }}>
            The Art of<br /><em style={{ fontStyle:"italic", color:"#c9a96e" }}>Refinement</em>
          </h1>
          <p className="sans" style={{ fontSize:14, fontWeight:300, color:"#8b7355", letterSpacing:3, marginBottom:40, textTransform:"uppercase" }}>Curated Luxury · Timeless Objects · Rare Finds</p>
          <div style={{ display:"flex", gap:16, justifyContent:"center" }}>
            <button className="btn-gold" style={{ padding:"14px 40px" }} onClick={() => document.getElementById("catalog")?.scrollIntoView({ behavior:"smooth" })}>Explore Collection</button>
            <button className="btn-ghost" style={{ padding:"14px 32px" }} onClick={() => setPage("about")}>Our Story</button>
          </div>
        </div>
        <div style={{ position:"absolute", bottom:0, left:0, right:0, height:120, background:"linear-gradient(to top,#0a0906,transparent)" }} />
      </div>

      {/* MARQUEE */}
      <div style={{ overflow:"hidden", borderTop:"1px solid rgba(201,169,110,.15)", borderBottom:"1px solid rgba(201,169,110,.15)", padding:"12px 0", background:"rgba(201,169,110,.03)" }}>
        <div style={{ display:"flex", gap:60, animation:"marquee 20s linear infinite", whiteSpace:"nowrap" }}>
          {[...Array(4)].flatMap(() => ["Free Worldwide Shipping on Orders Over $500","⬥","Authenticity Guaranteed","⬥","Exclusive Members Access","⬥","White Glove Delivery","⬥"]).map((t,i) => (
            <span key={i} className="sans" style={{ fontSize:10, letterSpacing:4, textTransform:"uppercase", color:t==="⬥"?"#c9a96e":"#6b6050", flexShrink:0 }}>{t}</span>
          ))}
        </div>
      </div>

      {/* CATALOG */}
      <div id="catalog" style={{ maxWidth:1400, margin:"0 auto", padding:"64px 40px" }}>
        <div style={{ marginBottom:48 }}>
          <div style={{ display:"flex", gap:12, alignItems:"center", flexWrap:"wrap", marginBottom:24 }}>
            <input className="input-luxe" placeholder="Search the collection…" value={search} onChange={e => setSearch(e.target.value)} style={{ maxWidth:320, padding:"11px 18px" }} />
            <select className="input-luxe" value={sort} onChange={e => setSort(e.target.value)} style={{ maxWidth:220, padding:"11px 18px", cursor:"pointer" }}>
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="newest">Newest</option>
            </select>
            <div className="sans" style={{ fontSize:11, color:"#6b6050", letterSpacing:2, marginLeft:"auto" }}>{products.length} PIECES</div>
          </div>
          <div style={{ display:"flex", flexWrap:"wrap" }}>
            {CATEGORIES.map(c => (
              <span key={c} className={`tag ${category===c?"active":""}`} onClick={() => setCategory(c)}>{c}</span>
            ))}
          </div>
        </div>

        {loading ? (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:2 }}>
            {[...Array(8)].map((_,i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:2 }}>
            {products.map((p, i) => (
              <ProductCard key={p._id || p.id} product={p} addToCart={addToCart} i={i} hoveredId={hoveredId} setHoveredId={setHoveredId} />
            ))}
          </div>
        )}
        {!loading && products.length === 0 && (
          <div style={{ textAlign:"center", padding:"80px 0" }}>
            <div className="serif" style={{ fontSize:40, color:"#3d3328", marginBottom:16 }}>✦</div>
            <p className="sans" style={{ fontSize:12, letterSpacing:3, color:"#6b6050", textTransform:"uppercase" }}>No pieces found in this collection</p>
          </div>
        )}
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div style={{ background:"#12100b", border:"1px solid rgba(201,169,110,.05)" }}>
      <div className="shimmer" style={{ height:240, background:"#1a1610" }} />
      <div style={{ padding:28 }}>
        <div className="shimmer" style={{ height:12, width:"60%", background:"#1a1610", marginBottom:12 }} />
        <div className="shimmer" style={{ height:20, width:"80%", background:"#1a1610", marginBottom:20 }} />
        <div className="shimmer" style={{ height:40, background:"#1a1610" }} />
      </div>
    </div>
  );
}

function ProductCard({ product: p, addToCart, i, hoveredId, setHoveredId }) {
  const id = p._id || p.id;
  return (
    <div className="card-hover fade-in" style={{ background:"#12100b", border:"1px solid rgba(201,169,110,.08)", position:"relative", animationDelay:`${i*.06}s`, cursor:"pointer" }}
      onMouseEnter={() => setHoveredId(id)} onMouseLeave={() => setHoveredId(null)}>
      {p.badge && <span className="pill" style={{ position:"absolute", top:16, left:16, zIndex:2, background:"rgba(201,169,110,.15)", color:"#c9a96e", border:"1px solid rgba(201,169,110,.3)" }}>{p.badge}</span>}
      <div style={{ height:240, display:"flex", alignItems:"center", justifyContent:"center", fontSize:80, background:"radial-gradient(ellipse at 50% 70%,rgba(201,169,110,.06),transparent)", transition:"transform .4s ease", transform:hoveredId===id?"scale(1.05)":"scale(1)" }}>{p.image}</div>
      <div style={{ padding:"28px 28px 24px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
          <div>
            <div className="sans" style={{ fontSize:9, letterSpacing:3, color:"#6b6050", textTransform:"uppercase", marginBottom:6 }}>{p.category}</div>
            <h3 className="serif" style={{ fontSize:22, fontWeight:400, color:"#e8e3da", lineHeight:1.2 }}>{p.name}</h3>
          </div>
          <div className="serif" style={{ fontSize:20, color:"#c9a96e", fontWeight:300, flexShrink:0, paddingLeft:12, paddingTop:18 }}>{fmt(p.price)}</div>
        </div>
        <p className="sans" style={{ fontSize:12, color:"#6b6050", fontWeight:300, lineHeight:1.7, marginBottom:20, minHeight:52 }}>{p.description}</p>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20 }}>
          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
            <div className="star">{"★".repeat(Math.round(p.rating || 0))}{"☆".repeat(5-Math.round(p.rating || 0))}</div>
            <span className="sans" style={{ fontSize:11, color:"#6b6050" }}>{(p.rating||0).toFixed(1)} ({p.numReviews||p.reviews||0})</span>
          </div>
          <span className="sans" style={{ fontSize:10, color:p.stock<5?"#d97706":"#6b6050", letterSpacing:1 }}>{p.stock<5?`Only ${p.stock} left`:"In stock"}</span>
        </div>
        <button className="btn-gold" style={{ width:"100%", padding:"13px 0", fontSize:10, letterSpacing:3 }} onClick={() => addToCart(p)} disabled={p.stock===0}>
          {p.stock===0?"Sold Out":"Add to Cart"}
        </button>
      </div>
    </div>
  );
}

// ─── CART PAGE ────────────────────────────────────────────────────────────────
function CartPage({ cart, removeFromCart, updateQty, cartTotal, clearCart, user, setPage, showToast }) {
  const [submitting, setSubmitting] = useState(false);

  const checkout = async () => {
    if (!user) { setPage("login"); return; }
    setSubmitting(true);
    try {
      await orderApi.place({
        items: cart.map(i => ({ productId: i._id || i.id, quantity: i.qty })),
        shipping: { fullName: user.name, address: "123 Luxury Lane", city: "Paris", country: "France", zip: "75001" },
        paymentMethod: "card",
      });
      clearCart();
      setPage("orders");
      showToast("Order placed successfully! 🎉");
    } catch (err) {
      showToast(err.message || "Checkout failed", "error");
    }
    setSubmitting(false);
  };

  if (cart.length === 0) return (
    <div style={{ maxWidth:800, margin:"0 auto", padding:"120px 40px", textAlign:"center" }}>
      <div className="serif" style={{ fontSize:80, color:"#2a2318", marginBottom:24 }}>✦</div>
      <h2 className="serif" style={{ fontSize:42, fontWeight:300, color:"#e8e3da", marginBottom:16 }}>Your cart is empty</h2>
      <p className="sans" style={{ fontSize:12, letterSpacing:3, color:"#6b6050", textTransform:"uppercase", marginBottom:40 }}>Discover pieces worthy of you</p>
      <button className="btn-gold" style={{ padding:"14px 40px" }} onClick={() => setPage("shop")}>Explore Collection</button>
    </div>
  );

  const shipping = cartTotal >= 500 ? 0 : 25;

  return (
    <div style={{ maxWidth:1100, margin:"0 auto", padding:"64px 40px" }}>
      <div className="serif" style={{ fontSize:48, fontWeight:300, color:"#e8e3da", marginBottom:8 }}>Your Selection</div>
      <div className="sans" style={{ fontSize:10, letterSpacing:4, color:"#6b6050", textTransform:"uppercase", marginBottom:56 }}>{cart.reduce((s,i)=>s+i.qty,0)} piece(s) curated for you</div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 360px", gap:48, alignItems:"start" }}>
        <div>
          {cart.map(item => (
            <div key={item._id||item.id} className="fade-in" style={{ display:"flex", gap:24, padding:"28px 0", borderBottom:"1px solid rgba(201,169,110,.1)" }}>
              <div style={{ width:100, height:100, background:"#1a1610", display:"flex", alignItems:"center", justifyContent:"center", fontSize:48, flexShrink:0 }}>{item.image}</div>
              <div style={{ flex:1 }}>
                <div className="sans" style={{ fontSize:9, letterSpacing:3, color:"#6b6050", textTransform:"uppercase", marginBottom:4 }}>{item.category}</div>
                <h3 className="serif" style={{ fontSize:20, fontWeight:400, color:"#e8e3da", marginBottom:8 }}>{item.name}</h3>
                <div className="serif" style={{ fontSize:18, color:"#c9a96e", fontWeight:300 }}>{fmt(item.price)}</div>
              </div>
              <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:16 }}>
                <div style={{ display:"flex", alignItems:"center" }}>
                  <button className="qty-btn" onClick={() => updateQty(item._id||item.id, item.qty-1)}>−</button>
                  <span className="sans" style={{ width:40, textAlign:"center", fontSize:14, color:"#e8e3da" }}>{item.qty}</span>
                  <button className="qty-btn" onClick={() => updateQty(item._id||item.id, item.qty+1)}>+</button>
                </div>
                <div className="serif" style={{ fontSize:18, color:"#e8e3da" }}>{fmt(item.price*item.qty)}</div>
                <button onClick={() => removeFromCart(item._id||item.id)} className="sans" style={{ background:"none", border:"none", color:"#6b6050", fontSize:10, cursor:"pointer", letterSpacing:2, textTransform:"uppercase" }}>Remove</button>
              </div>
            </div>
          ))}
        </div>
        <div style={{ background:"#12100b", border:"1px solid rgba(201,169,110,.15)", padding:36 }}>
          <div className="serif" style={{ fontSize:22, color:"#e8e3da", marginBottom:28 }}>Order Summary</div>
          <div className="divider" style={{ marginBottom:24 }} />
          {cart.map(item => (
            <div key={item._id||item.id} style={{ display:"flex", justifyContent:"space-between", marginBottom:12 }}>
              <span className="sans" style={{ fontSize:12, color:"#8b7355", fontWeight:300 }}>{item.name} × {item.qty}</span>
              <span className="sans" style={{ fontSize:12, color:"#c8bfb0" }}>{fmt(item.price*item.qty)}</span>
            </div>
          ))}
          <div className="divider" style={{ margin:"20px 0" }} />
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
            <span className="sans" style={{ fontSize:11, color:"#6b6050", letterSpacing:2, textTransform:"uppercase" }}>Subtotal</span>
            <span className="sans" style={{ fontSize:13, color:"#c8bfb0" }}>{fmt(cartTotal)}</span>
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:28 }}>
            <span className="sans" style={{ fontSize:11, color:"#6b6050", letterSpacing:2, textTransform:"uppercase" }}>Shipping</span>
            <span className="sans" style={{ fontSize:11, color:shipping===0?"#2d6b2d":"#c8bfb0", letterSpacing:1 }}>{shipping===0?"Complimentary":fmt(shipping)}</span>
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:32 }}>
            <span className="serif" style={{ fontSize:18, color:"#e8e3da" }}>Total</span>
            <span className="serif" style={{ fontSize:22, color:"#c9a96e" }}>{fmt(cartTotal+shipping)}</span>
          </div>
          <button className="btn-gold" style={{ width:"100%", padding:"16px 0", fontSize:11, letterSpacing:3 }} onClick={checkout} disabled={submitting}>
            {submitting?"Processing…":user?"Complete Purchase":"Sign In to Purchase"}
          </button>
          <button className="btn-ghost" style={{ width:"100%", padding:"13px 0", marginTop:12 }} onClick={() => setPage("shop")}>Continue Shopping</button>
          <div className="sans" style={{ fontSize:10, color:"#4a3f30", textAlign:"center", marginTop:24, letterSpacing:1, lineHeight:1.8 }}>🔒 SSL Encrypted · Authenticity Guaranteed<br/>Free Returns Within 30 Days</div>
        </div>
      </div>
    </div>
  );
}

// ─── LOGIN PAGE ───────────────────────────────────────────────────────────────
function LoginPage({ login, setPage }) {
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  const handleLogin = async () => {
    if (!email || !password) { setError("Please enter your credentials."); return; }
    setLoading(true);
    try {
      await login(email, password);
      setPage("shop");
    } catch (err) {
      setError(err.message || "Invalid credentials. Try admin@luxe.com / admin123");
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight:"calc(100vh - 72px)", display:"flex", alignItems:"center", justifyContent:"center", padding:40 }}>
      <div style={{ width:"100%", maxWidth:440 }} className="fade-in">
        <div style={{ textAlign:"center", marginBottom:56 }}>
          <div className="serif" style={{ fontSize:56, color:"#c9a96e", fontWeight:300, letterSpacing:8 }}>LUXE</div>
          <div className="divider" style={{ margin:"20px auto", maxWidth:80 }} />
          <p className="sans" style={{ fontSize:10, letterSpacing:4, color:"#6b6050", textTransform:"uppercase" }}>Member Access</p>
        </div>
        <div style={{ background:"#12100b", border:"1px solid rgba(201,169,110,.12)", padding:48 }}>
          {[["Email Address","email","your@email.com",email,setEmail],["Password","password","••••••••",password,setPassword]].map(([label, type, ph, val, setter]) => (
            <div key={label} style={{ marginBottom:type==="password"?32:20 }}>
              <label className="sans" style={{ fontSize:9, letterSpacing:3, color:"#6b6050", textTransform:"uppercase", display:"block", marginBottom:8 }}>{label}</label>
              <input className="input-luxe" type={type} placeholder={ph} value={val} onChange={e => { setter(e.target.value); setError(""); }} onKeyDown={e => e.key==="Enter" && handleLogin()} />
            </div>
          ))}
          {error && <div className="sans" style={{ fontSize:11, color:"#d97706", marginBottom:20, letterSpacing:1, background:"rgba(217,119,6,.08)", padding:"12px 14px", border:"1px solid rgba(217,119,6,.2)" }}>{error}</div>}
          <button className="btn-gold" style={{ width:"100%", padding:"16px 0", fontSize:11, letterSpacing:3 }} onClick={handleLogin} disabled={loading}>
            {loading?"Authenticating…":"Enter the Atelier"}
          </button>
          <div style={{ marginTop:32, padding:16, background:"rgba(255,255,255,.02)", border:"1px solid rgba(255,255,255,.05)" }}>
            <div className="sans" style={{ fontSize:10, color:"#6b6050", letterSpacing:1, marginBottom:8 }}>Demo Credentials</div>
            <div className="sans" style={{ fontSize:11, color:"#8b7355", lineHeight:2 }}>Admin: admin@luxe.com / admin123<br/>User: jane@luxe.com / jane123</div>
          </div>
        </div>
        <button className="sans" style={{ background:"none", border:"none", color:"#6b6050", fontSize:11, cursor:"pointer", letterSpacing:2, textTransform:"uppercase", marginTop:24, display:"block", margin:"24px auto 0" }} onClick={() => setPage("shop")}>← Return to Collection</button>
      </div>
    </div>
  );
}

// ─── ORDERS PAGE ──────────────────────────────────────────────────────────────
function OrdersPage({ user, setPage }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setPage("login"); return; }
    orderApi.myOrders().then(data => { setOrders(data); setLoading(false); }).catch(() => setLoading(false));
  }, [user]); // eslint-disable-line

  if (loading) return <div style={{ textAlign:"center", padding:"80px 0", color:"#6b6050", fontFamily:"Jost,sans-serif", letterSpacing:3, textTransform:"uppercase", fontSize:11 }}>Loading orders…</div>;

  return (
    <div style={{ maxWidth:1100, margin:"0 auto", padding:"64px 40px" }}>
      <div className="serif" style={{ fontSize:48, fontWeight:300, color:"#e8e3da", marginBottom:8 }}>Your Orders</div>
      <div className="sans" style={{ fontSize:10, letterSpacing:4, color:"#6b6050", textTransform:"uppercase", marginBottom:56 }}>{orders.length} order{orders.length!==1?"s":""} in your history</div>
      {orders.length === 0
        ? <div className="serif" style={{ fontSize:24, color:"#3d3328", textAlign:"center", padding:"80px 0" }}>No orders yet. Discover the collection.</div>
        : orders.map(order => (
          <div key={order._id} className="fade-in" style={{ background:"#12100b", border:"1px solid rgba(201,169,110,.1)", marginBottom:20, overflow:"hidden" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"20px 28px", borderBottom:"1px solid rgba(201,169,110,.08)", background:"rgba(201,169,110,.02)" }}>
              <div>
                <span className="sans" style={{ fontSize:12, fontWeight:500, color:"#c9a96e", letterSpacing:2 }}>{order.orderNumber}</span>
                <span className="sans" style={{ fontSize:11, color:"#6b6050", marginLeft:20, letterSpacing:1 }}>{order.createdAt?.split("T")[0]}</span>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:20 }}>
                <span className="serif" style={{ fontSize:18, color:"#e8e3da" }}>{fmt(order.total)}</span>
                <span style={{ padding:"4px 16px", borderRadius:2, fontSize:10, fontFamily:"Jost,sans-serif", fontWeight:500, letterSpacing:2, textTransform:"uppercase", color:"#fff", background:STATUS_COLORS[order.status]||"#8b7355" }}>{order.status}</span>
              </div>
            </div>
            <div style={{ padding:"20px 28px" }}>
              {order.items?.map(item => (
                <div key={item._id} style={{ display:"flex", alignItems:"center", gap:16, marginBottom:12 }}>
                  <span style={{ fontSize:28 }}>{item.image}</span>
                  <span className="serif" style={{ fontSize:16, color:"#c8bfb0" }}>{item.name}</span>
                  <span className="sans" style={{ fontSize:11, color:"#6b6050" }}>× {item.quantity}</span>
                  <span className="serif" style={{ fontSize:15, color:"#c9a96e", marginLeft:"auto" }}>{fmt(item.price*item.quantity)}</span>
                </div>
              ))}
            </div>
          </div>
        ))
      }
    </div>
  );
}

// ─── ADMIN PAGE ───────────────────────────────────────────────────────────────
function AdminPage({ showToast }) {
  const [tab, setTab]             = useState("dashboard");
  const [products, setProducts]   = useState([]);
  const [orders, setOrders]       = useState([]);
  const [users, setUsers]         = useState([]);
  const [stats, setStats]         = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showAddForm, setShowAddForm]       = useState(false);
  const [newProd, setNewProd] = useState({ name:"", category:"Watches", price:"", stock:"", image:"✨", description:"", badge:"" });

  useEffect(() => {
    productApi.list({ limit:100 }).then(d => setProducts(d.products||[])).catch(()=>{});
    orderApi.all({ limit:100 }).then(d => setOrders(d.orders||[])).catch(()=>{});
    userApi.list().then(setUsers).catch(()=>{});
    orderApi.stats().then(setStats).catch(()=>{});
  }, []);

  const addProduct = async () => {
    if (!newProd.name || !newProd.price) { showToast("Name and price required","error"); return; }
    try {
      const p = await productApi.create({ ...newProd, price:Number(newProd.price), stock:Number(newProd.stock)||10 });
      setProducts(prev => [p, ...prev]);
      setNewProd({ name:"", category:"Watches", price:"", stock:"", image:"✨", description:"", badge:"" });
      setShowAddForm(false);
      showToast("Product added to collection");
    } catch (err) { showToast(err.message, "error"); }
  };

  const saveEdit = async () => {
    try {
      const p = await productApi.update(editingProduct._id, { ...editingProduct, price:Number(editingProduct.price), stock:Number(editingProduct.stock) });
      setProducts(prev => prev.map(x => x._id===p._id?p:x));
      setEditingProduct(null);
      showToast("Product updated");
    } catch (err) { showToast(err.message, "error"); }
  };

  const deleteProduct = async (id) => {
    try {
      await productApi.remove(id);
      setProducts(prev => prev.filter(p => p._id!==id));
      showToast("Product removed");
    } catch (err) { showToast(err.message, "error"); }
  };

  const updateOrderStatus = async (id, status) => {
    try {
      const o = await orderApi.updateStatus(id, status);
      setOrders(prev => prev.map(x => x._id===o._id?o:x));
      showToast("Order status updated");
    } catch (err) { showToast(err.message, "error"); }
  };

  const TABS = ["dashboard","products","orders","users"];
  const PRODUCT_FIELDS = [["name","Name"],["price","Price"],["stock","Stock"],["image","Emoji Icon"],["badge","Badge"]];

  return (
    <div style={{ maxWidth:1400, margin:"0 auto", padding:"64px 40px" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:48 }}>
        <div>
          <div className="sans" style={{ fontSize:10, letterSpacing:4, color:"#8b7355", textTransform:"uppercase", marginBottom:8 }}>Command Center</div>
          <div className="serif" style={{ fontSize:48, fontWeight:300, color:"#e8e3da" }}>Admin Panel</div>
        </div>
        <div style={{ display:"flex", gap:2 }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)} className="sans" style={{ padding:"10px 24px", fontSize:10, letterSpacing:3, textTransform:"uppercase", background:tab===t?"#c9a96e":"transparent", color:tab===t?"#0a0906":"#6b6050", border:`1px solid ${tab===t?"#c9a96e":"rgba(201,169,110,.2)"}`, cursor:"pointer", transition:"all .2s" }}>{t}</button>
          ))}
        </div>
      </div>

      {tab==="dashboard" && stats && (
        <div className="fade-in">
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:20, marginBottom:48 }}>
            {[["Total Revenue",fmt(stats.totalRevenue||0),"💰"],["Total Orders",stats.totalOrders||0,"📦"],["Products",products.length,"✨"],["Avg Order",fmt(stats.avgOrder||0),"📊"]].map(([label,value,icon]) => (
              <div key={label} className="admin-stat">
                <div style={{ fontSize:28, marginBottom:12 }}>{icon}</div>
                <div className="sans" style={{ fontSize:9, letterSpacing:3, color:"#6b6050", textTransform:"uppercase", marginBottom:8 }}>{label}</div>
                <div className="serif" style={{ fontSize:32, color:"#c9a96e", fontWeight:300 }}>{value}</div>
              </div>
            ))}
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24 }}>
            <div style={{ background:"#12100b", border:"1px solid rgba(201,169,110,.1)", padding:28 }}>
              <div className="serif" style={{ fontSize:20, color:"#e8e3da", marginBottom:20 }}>Recent Orders</div>
              <table><thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>{orders.slice(0,5).map(o => (
                  <tr key={o._id}>
                    <td style={{ color:"#c9a96e" }}>{o.orderNumber}</td>
                    <td style={{ fontSize:11 }}>{o.user?.name||"—"}</td>
                    <td>{fmt(o.total)}</td>
                    <td><span style={{ color:STATUS_COLORS[o.status], fontSize:11, fontFamily:"Jost,sans-serif" }}>{o.status}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <div style={{ background:"#12100b", border:"1px solid rgba(201,169,110,.1)", padding:28 }}>
              <div className="serif" style={{ fontSize:20, color:"#e8e3da", marginBottom:20 }}>Low Stock Alert</div>
              {products.filter(p=>p.stock<6).map(p => (
                <div key={p._id} style={{ display:"flex", alignItems:"center", gap:12, marginBottom:16 }}>
                  <span style={{ fontSize:24 }}>{p.image}</span>
                  <div><div className="sans" style={{ fontSize:12, color:"#c8bfb0" }}>{p.name}</div><div className="sans" style={{ fontSize:10, color:"#d97706", letterSpacing:1 }}>Only {p.stock} remaining</div></div>
                </div>
              ))}
              {products.filter(p=>p.stock<6).length===0 && <div className="sans" style={{ fontSize:12, color:"#6b6050" }}>All products well stocked ✓</div>}
            </div>
          </div>
        </div>
      )}

      {tab==="products" && (
        <div className="fade-in">
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:24 }}>
            <div className="sans" style={{ fontSize:11, color:"#6b6050", letterSpacing:2 }}>{products.length} products</div>
            <button className="btn-gold" style={{ padding:"10px 24px" }} onClick={() => setShowAddForm(!showAddForm)}>+ Add Product</button>
          </div>
          {showAddForm && (
            <div className="fade-in" style={{ background:"#12100b", border:"1px solid rgba(201,169,110,.2)", padding:32, marginBottom:24 }}>
              <div className="serif" style={{ fontSize:20, color:"#e8e3da", marginBottom:24 }}>New Product</div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:16 }}>
                {PRODUCT_FIELDS.map(([k,label]) => (
                  <div key={k}>
                    <label className="sans" style={{ fontSize:9, letterSpacing:3, color:"#6b6050", textTransform:"uppercase", display:"block", marginBottom:6 }}>{label}</label>
                    <input className="input-luxe" value={newProd[k]} onChange={e => setNewProd(p=>({...p,[k]:e.target.value}))} />
                  </div>
                ))}
                <div>
                  <label className="sans" style={{ fontSize:9, letterSpacing:3, color:"#6b6050", textTransform:"uppercase", display:"block", marginBottom:6 }}>Category</label>
                  <select className="input-luxe" value={newProd.category} onChange={e => setNewProd(p=>({...p,category:e.target.value}))}>
                    {["Watches","Accessories","Apparel","Fragrance","Jewelry","Lifestyle"].map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ marginTop:16 }}>
                <label className="sans" style={{ fontSize:9, letterSpacing:3, color:"#6b6050", textTransform:"uppercase", display:"block", marginBottom:6 }}>Description</label>
                <textarea className="input-luxe" rows={3} style={{ resize:"vertical" }} value={newProd.description} onChange={e => setNewProd(p=>({...p,description:e.target.value}))} />
              </div>
              <div style={{ display:"flex", gap:12, marginTop:20 }}>
                <button className="btn-gold" style={{ padding:"10px 28px" }} onClick={addProduct}>Add Product</button>
                <button className="btn-ghost" style={{ padding:"10px 20px" }} onClick={() => setShowAddForm(false)}>Cancel</button>
              </div>
            </div>
          )}
          {editingProduct && (
            <div className="fade-in" style={{ background:"#1a1610", border:"1px solid rgba(201,169,110,.3)", padding:32, marginBottom:24 }}>
              <div className="serif" style={{ fontSize:20, color:"#e8e3da", marginBottom:20 }}>Edit: {editingProduct.name}</div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:16 }}>
                {PRODUCT_FIELDS.map(([k,label]) => (
                  <div key={k}>
                    <label className="sans" style={{ fontSize:9, letterSpacing:3, color:"#6b6050", textTransform:"uppercase", display:"block", marginBottom:6 }}>{label}</label>
                    <input className="input-luxe" value={editingProduct[k]||""} onChange={e => setEditingProduct(p=>({...p,[k]:e.target.value}))} />
                  </div>
                ))}
              </div>
              <div style={{ marginTop:16 }}>
                <label className="sans" style={{ fontSize:9, letterSpacing:3, color:"#6b6050", textTransform:"uppercase", display:"block", marginBottom:6 }}>Description</label>
                <textarea className="input-luxe" rows={3} style={{ resize:"vertical" }} value={editingProduct.description||""} onChange={e => setEditingProduct(p=>({...p,description:e.target.value}))} />
              </div>
              <div style={{ display:"flex", gap:12, marginTop:20 }}>
                <button className="btn-gold" style={{ padding:"10px 28px" }} onClick={saveEdit}>Save Changes</button>
                <button className="btn-ghost" style={{ padding:"10px 20px" }} onClick={() => setEditingProduct(null)}>Cancel</button>
              </div>
            </div>
          )}
          <div style={{ background:"#12100b", border:"1px solid rgba(201,169,110,.1)" }}>
            <table>
              <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Rating</th><th>Actions</th></tr></thead>
              <tbody>{products.map(p => (
                <tr key={p._id}>
                  <td><span style={{ marginRight:10, fontSize:20 }}>{p.image}</span><span className="serif" style={{ fontSize:15, color:"#e8e3da" }}>{p.name}</span></td>
                  <td><span style={{ fontSize:10, fontFamily:"Jost,sans-serif", letterSpacing:2, textTransform:"uppercase", color:"#8b7355" }}>{p.category}</span></td>
                  <td><span className="serif" style={{ color:"#c9a96e" }}>{fmt(p.price)}</span></td>
                  <td><span style={{ color:p.stock<5?"#d97706":"#c8bfb0", fontFamily:"Jost,sans-serif" }}>{p.stock}</span></td>
                  <td><span className="star">{(p.rating||0).toFixed(1)}</span></td>
                  <td>
                    <button className="sans" style={{ background:"none", border:"1px solid rgba(201,169,110,.3)", color:"#c9a96e", padding:"5px 14px", fontSize:9, letterSpacing:2, cursor:"pointer", marginRight:8, textTransform:"uppercase" }} onClick={() => setEditingProduct({...p})}>Edit</button>
                    <button className="sans" style={{ background:"none", border:"1px solid rgba(139,37,37,.4)", color:"#d97070", padding:"5px 14px", fontSize:9, letterSpacing:2, cursor:"pointer", textTransform:"uppercase" }} onClick={() => deleteProduct(p._id)}>Remove</button>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}

      {tab==="orders" && (
        <div className="fade-in" style={{ background:"#12100b", border:"1px solid rgba(201,169,110,.1)" }}>
          <table>
            <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Total</th><th>Status</th><th>Update</th></tr></thead>
            <tbody>{orders.map(o => (
              <tr key={o._id}>
                <td style={{ color:"#c9a96e", fontFamily:"Jost,sans-serif", fontWeight:500 }}>{o.orderNumber}</td>
                <td>{o.createdAt?.split("T")[0]}</td>
                <td><span className="sans" style={{ fontSize:11, color:"#8b7355" }}>{o.user?.name||"—"}</span></td>
                <td className="serif" style={{ color:"#e8e3da" }}>{fmt(o.total)}</td>
                <td><span style={{ padding:"4px 12px", borderRadius:2, fontSize:10, fontFamily:"Jost,sans-serif", fontWeight:500, letterSpacing:1.5, textTransform:"uppercase", color:"#fff", background:STATUS_COLORS[o.status]||"#8b7355" }}>{o.status}</span></td>
                <td>
                  <select className="input-luxe" style={{ padding:"6px 10px", fontSize:11, width:"auto" }} value={o.status} onChange={e => updateOrderStatus(o._id, e.target.value)}>
                    {["Processing","Shipped","Delivered","Cancelled"].map(s=><option key={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}

      {tab==="users" && (
        <div className="fade-in" style={{ background:"#12100b", border:"1px solid rgba(201,169,110,.1)" }}>
          <table>
            <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
            <tbody>{users.map(u => (
              <tr key={u._id}>
                <td>
                  <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                    <div style={{ width:36, height:36, borderRadius:"50%", background:"linear-gradient(135deg,#8b7355,#c9a96e)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontFamily:"Jost,sans-serif", fontWeight:500, color:"#0a0906" }}>{u.avatar||u.name?.[0]||"?"}</div>
                    <span className="serif" style={{ fontSize:15, color:"#e8e3da" }}>{u.name}</span>
                  </div>
                </td>
                <td style={{ color:"#8b7355", fontFamily:"Jost,sans-serif" }}>{u.email}</td>
                <td><span className="pill" style={{ background:u.role==="admin"?"rgba(201,169,110,.2)":"rgba(255,255,255,.05)", color:u.role==="admin"?"#c9a96e":"#8b7355", border:`1px solid ${u.role==="admin"?"rgba(201,169,110,.4)":"rgba(255,255,255,.1)"}` }}>{u.role}</span></td>
                <td className="sans" style={{ fontSize:11, color:"#6b6050" }}>{u.createdAt?.split("T")[0]}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── ABOUT PAGE ───────────────────────────────────────────────────────────────
function AboutPage() {
  return (
    <div style={{ maxWidth:800, margin:"0 auto", padding:"100px 40px", textAlign:"center" }}>
      <div className="serif" style={{ fontSize:13, letterSpacing:8, color:"#8b7355", textTransform:"uppercase", marginBottom:32 }}>Est. MMXIX</div>
      <h1 className="serif" style={{ fontSize:64, fontWeight:300, color:"#e8e3da", lineHeight:1.1, marginBottom:40 }}>The Pursuit of<br /><em style={{ color:"#c9a96e" }}>the Extraordinary</em></h1>
      <div className="divider" style={{ marginBottom:56 }} />
      {["LUXE Atelier was born from a singular obsession: the belief that extraordinary objects transform ordinary life. We travel the world's ateliers, workshops, and maisons seeking pieces made with conviction — by hands that have spent decades mastering their craft.",
        "Every piece in our collection is authenticated, documented, and presented with the attention it deserves. We don't curate trends. We curate permanence — objects that will outlast fashion and grow more meaningful with time.",
        "Our clients are collectors, tastemakers, and quiet connoisseurs who understand that true luxury is not about display but about the private satisfaction of living beautifully."
      ].map((text, i) => (
        <p key={i} className="sans" style={{ fontSize:15, fontWeight:300, color:"#8b7355", lineHeight:2, marginBottom:32, letterSpacing:.5 }}>{text}</p>
      ))}
      <div className="divider" style={{ marginBottom:56 }} />
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:40, textAlign:"center" }}>
        {[["2019","Founded in Paris"],["200+","Curated Pieces"],["40+","Countries Served"]].map(([n,l]) => (
          <div key={n}>
            <div className="serif" style={{ fontSize:48, color:"#c9a96e", fontWeight:300 }}>{n}</div>
            <div className="sans" style={{ fontSize:10, letterSpacing:3, color:"#6b6050", textTransform:"uppercase", marginTop:8 }}>{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── MOCK DATA (fallback when backend is unavailable) ────────────────────────
const MOCK_PRODUCTS = [
  { _id:"1", name:"Obsidian Timepiece", category:"Watches", price:4200, stock:8, image:"⌚", description:"Hand-crafted Swiss movement, sapphire crystal glass with midnight obsidian dial.", rating:4.9, numReviews:128, badge:"Bestseller" },
  { _id:"2", name:"Velvet Noir Bag", category:"Accessories", price:1850, stock:12, image:"👜", description:"Italian full-grain leather with 24k gold hardware. A statement of timeless luxury.", rating:4.8, numReviews:94, badge:"New" },
  { _id:"3", name:"Cashmere Cloud Coat", category:"Apparel", price:2900, stock:5, image:"🧥", description:"Pure Mongolian cashmere, double-faced, structured silhouette. Warmth meets sculpture.", rating:4.9, numReviews:77, badge:"" },
  { _id:"4", name:"Amber Oud Parfum", category:"Fragrance", price:680, stock:24, image:"🪔", description:"Rare Laotian oud wood blended with Madagascan vanilla. 60ml, 30% concentration.", rating:5.0, numReviews:203, badge:"Exclusive" },
  { _id:"5", name:"Diamond Stud Set", category:"Jewelry", price:7800, stock:3, image:"💎", description:"1.2ct conflict-free diamonds, platinum setting. GIA certified. Arrives in silk box.", rating:4.9, numReviews:56, badge:"Limited" },
  { _id:"6", name:"Ebony Chess Set", category:"Lifestyle", price:1240, stock:7, image:"♟️", description:"Hand-carved Macassar ebony and boxwood. Tournament-weight pieces, brass inlaid board.", rating:4.7, numReviews:41, badge:"" },
  { _id:"7", name:"Silk Smoking Jacket", category:"Apparel", price:1680, stock:9, image:"🥼", description:"100% Charmeuse silk, contrast lapels, hand-rolled buttonholes. Atelier tailored.", rating:4.8, numReviews:63, badge:"New" },
  { _id:"8", name:"Crystal Decanter", category:"Lifestyle", price:890, stock:15, image:"🫙", description:"Lead-free Bohemian crystal, hand-cut floral motif. 750ml, gift-boxed.", rating:4.6, numReviews:88, badge:"" },
];
