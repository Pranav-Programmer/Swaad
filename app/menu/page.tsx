"use client";

import { useEffect, useState, useMemo } from "react";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { db } from "@/lib/firebase";
import { MenuItem } from "@/types";
import { MenuItemCard } from "@/components/menu/MenuItemCard";
import { CategoryFilter } from "@/components/menu/CategoryFilter";
import { FloatingCart } from "@/components/menu/FloatingCart";
import { MenuSkeleton } from "@/components/menu/MenuSkeleton";
import { KitchenClosedBanner } from "@/components/ui/KitchenClosedBanner";

const DEMO_ITEMS: MenuItem[] = [
  { id: "d1", name: "Kolkata Chicken Biryani",   description: "Authentic long-grain basmati with succulent chicken and the iconic Kolkata potato.", price: 349, category: "Biryani & Rice", isVeg: false, isAvailable: true,  imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&q=80", createdAt: null as never, updatedAt: null as never },
  { id: "d2", name: "Smoky Paneer Tikka",         description: "Clay-oven roasted cottage cheese marinated in a secret spice blend.",                price: 289, category: "Starters",     isVeg: true,  isAvailable: true,  imageUrl: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=500&q=80", createdAt: null as never, updatedAt: null as never },
  { id: "d3", name: "The Glow Salad",             description: "Fresh seasonal harvest tossed with activated seeds and lemon dressing.",             price: 199, category: "Starters",     isVeg: true,  isAvailable: true,  imageUrl: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500&q=80", createdAt: null as never, updatedAt: null as never },
  { id: "d4", name: "Neon Butter Chicken",        description: "Old Delhi style makhani gravy with tender pulled chicken pieces.",                   price: 429, category: "Main Course",  isVeg: false, isAvailable: true,  imageUrl: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=500&q=80", createdAt: null as never, updatedAt: null as never },
  { id: "d5", name: "24-Hour Dal Makhani",        description: "Slow-cooked over coal for an entire day. Velvety, buttery, and deeply flavoured.",   price: 249, category: "Main Course",  isVeg: true,  isAvailable: true,  imageUrl: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&q=80", createdAt: null as never, updatedAt: null as never },
  { id: "d6", name: "Firecracker Chicken",        description: "Crispy, spicy bites tossed with curry leaves and our signature hot sauce.",          price: 219, category: "Starters",     isVeg: false, isAvailable: true,  imageUrl: "https://images.unsplash.com/photo-1608039755401-742074f0548d?w=500&q=80", createdAt: null as never, updatedAt: null as never },
  { id: "d7", name: "Tandoori Roti",              description: "Butter-brushed whole wheat flatbread baked fresh in our clay oven.",                  price: 45,  category: "Breads",       isVeg: true,  isAvailable: true,  imageUrl: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500&q=80", createdAt: null as never, updatedAt: null as never },
  { id: "d8", name: "Mango Lassi",                description: "Chilled blended yoghurt with Alphonso mango pulp and a pinch of cardamom.",          price: 99,  category: "Beverages",    isVeg: true,  isAvailable: true,  imageUrl: "https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=500&q=80", createdAt: null as never, updatedAt: null as never },
  { id: "d9", name: "Gulab Jamun (2 pcs)",        description: "Soft milk-solid dumplings soaked in rose-flavoured sugar syrup.",                    price: 89,  category: "Desserts",     isVeg: true,  isAvailable: false, imageUrl: "https://images.unsplash.com/photo-1666178243010-30616cf96f54?w=500&q=80", createdAt: null as never, updatedAt: null as never },
];

const ALL_CATEGORIES = ["All", "Veg", "Non-Veg", "Breakfast", "Starters", "Main Course", "Biryani & Rice", "Breads", "Desserts", "Beverages"];

export default function MenuPage() {
  const [items,          setItems]          = useState<MenuItem[]>([]);
  const [loading,        setLoading]        = useState(true);
  const [search,         setSearch]         = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [vegOnly,        setVegOnly]        = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const q    = query(collection(db, "menu"), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        setItems(snap.empty
          ? DEMO_ITEMS
          : snap.docs.map((d) => ({ id: d.id, ...d.data() } as MenuItem)));
      } catch {
        setItems(DEMO_ITEMS);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (vegOnly && !item.isVeg) return false;
      if (activeCategory === "Veg"     && !item.isVeg)  return false;
      if (activeCategory === "Non-Veg" && item.isVeg)   return false;
      if (activeCategory !== "All" && activeCategory !== "Veg" && activeCategory !== "Non-Veg" && item.category !== activeCategory) return false;
      if (search.trim() && !item.name.toLowerCase().includes(search.toLowerCase()) && !item.description.toLowerCase().includes(search.toLowerCase()) && !item.category.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [items, activeCategory, vegOnly, search]);

  const totalAvailable = items.filter((i) => i.isAvailable).length;
  const vegCount       = items.filter((i) => i.isVeg).length;

  return (
    <div style={{ background: "var(--bg)", minHeight: "100vh" }}>
      {/* Page header */}
      <div style={{ background: "var(--bg-surface)", borderBottom: "1px solid var(--border)", padding: "2.5rem 1rem 0", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: "600px", height: "200px", background: "radial-gradient(ellipse, rgba(57,255,20,0.05) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div className="container-max px-4 sm:px-6 lg:px-8">

          {/* Kitchen status banner — shown at very top of menu */}
          <div style={{ marginBottom: "1.25rem" }}>
            <KitchenClosedBanner />
          </div>

          <div style={{ marginBottom: "1.5rem" }}>
            <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(2.5rem,8vw,5rem)", textTransform: "uppercase", lineHeight: 1, color: "var(--text-primary)" }}>
              OUR{" "}
              <span style={{ color: "#39ff14", fontStyle: "italic", textShadow: "0 0 30px rgba(57,255,20,0.3)" }}>HOTTEST</span>
              PICKS
            </h1>
            <p style={{ color: "var(--text-secondary)", marginTop: "0.5rem", fontSize: "0.95rem" }}>
              From the streets of Kolkata to your doorstep.{" "}
              <span style={{ color: "var(--text-muted)" }}>{totalAvailable} items available · {vegCount} veg options</span>
            </p>
          </div>

          <div style={{ position: "relative", maxWidth: "480px", marginBottom: "1.5rem" }}>
            <Search size={16} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }} />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search for heat..." className="input-field" style={{ paddingLeft: "2.5rem", paddingRight: search ? "2.5rem" : "1rem" }} />
            {search && (
              <button onClick={() => setSearch("")} style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", cursor: "pointer", background: "none", border: "none", display: "flex", alignItems: "center" }}>
                <X size={14} />
              </button>
            )}
          </div>

          <CategoryFilter categories={ALL_CATEGORIES} active={activeCategory} onChange={setActiveCategory} vegOnly={vegOnly} onVegToggle={() => setVegOnly((v) => !v)} />
        </div>
      </div>

      {/* Grid */}
      <div className="container-max px-4 sm:px-6 lg:px-8" style={{ paddingTop: "2.5rem", paddingBottom: "6rem" }}>
        {loading ? (
          <MenuSkeleton />
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "5rem 1rem" }}>
            <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>🍽️</div>
            <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.5rem", color: "var(--text-primary)", marginBottom: "0.5rem" }}>Nothing found</h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>Try a different search or category</p>
            <button onClick={() => { setSearch(""); setActiveCategory("All"); setVegOnly(false); }} style={{ marginTop: "1.5rem", padding: "0.6rem 1.5rem", borderRadius: "9999px", background: "#39ff14", color: "#000", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "0.9rem", cursor: "pointer", border: "none" }}>
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <SlidersHorizontal size={14} style={{ color: "var(--text-muted)" }} />
              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                Showing <strong style={{ color: "var(--text-primary)" }}>{filtered.length}</strong> item{filtered.length !== 1 ? "s" : ""}
                {activeCategory !== "All" && ` in ${activeCategory}`}
                {search && ` for "${search}"`}
              </span>
            </div>
            <div style={{ display: "grid", gap: "1.25rem", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}>
              {filtered.map((item) => <MenuItemCard key={item.id} item={item} />)}
            </div>
          </>
        )}
      </div>

      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 30, background: "var(--bg-surface)", borderTop: "1px solid var(--border)", padding: "0.6rem 1rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "1.5rem", fontSize: "0.7rem", fontFamily: "var(--font-display)", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)" }}>
        <span>🛵 Pay on Delivery Only</span>
        <span style={{ color: "var(--border)" }}>•</span>
        <span>✦ Guaranteed Freshness</span>
      </div>

      <FloatingCart />
    </div>
  );
}
