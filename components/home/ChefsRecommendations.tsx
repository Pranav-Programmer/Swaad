"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShoppingCart, Leaf, Flame } from "lucide-react";
import { useEffect, useState } from "react";
import { collection, query, where, limit, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { MenuItem } from "@/types";
import { useCartStore } from "@/store/cartStore";
import toast from "react-hot-toast";

const DEMO_ITEMS: MenuItem[] = [
  {
    id: "demo-1",
    name: "Angari Paneer Tikka",
    description: "Smoky paneer cubes marinated in high-heat spices and cooked in clay oven.",
    price: 320,
    isVeg: true,
    isAvailable: true,
    category: "Starters",
    imageUrl: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=500&q=80",
    createdAt: null as never,
    updatedAt: null as never,
  },
  {
    id: "demo-2",
    name: "Authentic Mutton Biryani",
    description: "Fragrant rice layered with tender mutton and that iconic Kolkata potato.",
    price: 450,
    isVeg: false,
    isAvailable: true,
    category: "Biryani & Rice",
    imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&q=80",
    createdAt: null as never,
    updatedAt: null as never,
  },
  {
    id: "demo-3",
    name: "Garma Garam Wings",
    description: "8 pieces of double-fried wings tossed in our signature Naga chili sauce.",
    price: 280,
    isVeg: false,
    isAvailable: true,
    category: "Starters",
    imageUrl: "https://images.unsplash.com/photo-1608039755401-742074f0548d?w=500&q=80",
    createdAt: null as never,
    updatedAt: null as never,
  },
];

const BADGES = ["SPICY", "BESTSELLER", "KOLKATA SPECIAL", "EXTRA HOT", "NEW"];

export function ChefsRecommendations() {
  const [items, setItems] = useState<MenuItem[]>(DEMO_ITEMS);
  const addItem = useCartStore((s) => s.addItem);
  const isInCart = useCartStore((s) => s.isInCart);

  useEffect(() => {
    (async () => {
      try {
        const q = query(
          collection(db, "menu"),
          where("isAvailable", "==", true),
          limit(3)
        );
        const snap = await getDocs(q);
        if (!snap.empty) {
          setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() } as MenuItem)));
        }
      } catch {
        // Keep demo items
      }
    })();
  }, []);

  const handleAdd = (item: MenuItem) => {
    addItem(item);
    toast.success(`${item.name} added to cart!`, {
      icon: "🛒",
    });
  };

  return (
    <section className="section-padding" style={{ background: "var(--bg)" }}>
      <div className="container-max px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-end justify-between mb-10 flex-wrap gap-4">
          <div>
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 900,
                fontSize: "clamp(2rem, 5vw, 3.2rem)",
                textTransform: "uppercase",
                lineHeight: 1,
                color: "var(--text-primary)",
              }}
            >
              Chef&apos;s{" "}
              <span style={{ color: "#39ff14" }}>Recommendations</span>
            </h2>
            <p
              style={{
                color: "var(--text-secondary)",
                marginTop: "0.5rem",
                fontFamily: "var(--font-body)",
              }}
            >
              Handpicked flavors that define Swaad Garma Garam
            </p>
          </div>
          <Link
            href="/menu"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.375rem",
              fontSize: "0.875rem",
              color: "#39ff14",
              fontWeight: 600,
              transition: "gap 0.2s",
              textDecoration: "none",
            }}
          >
            Explore Full Menu <ArrowRight size={15} />
          </Link>
        </div>

        {/* Cards grid */}
        <div
          className="grid gap-5"
          style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}
        >
          {items.map((item, index) => (
            <div
              key={item.id}
              className="card"
              style={{
                overflow: "hidden",
                position: "relative",
                transition: "border-color 0.3s, box-shadow 0.3s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "rgba(57,255,20,0.3)";
                (e.currentTarget as HTMLElement).style.boxShadow = "0 0 10px rgba(57,255,20,0.15)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
                (e.currentTarget as HTMLElement).style.boxShadow = "var(--shadow)";
              }}
            >
              {/* Image */}
              <div
                style={{
                  position: "relative",
                  height: "200px",
                  overflow: "hidden",
                  background: "var(--bg-card-hover)",
                }}
              >
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    fill
                    className="object-cover"
                    style={{ transition: "transform 0.5s" }}
                    onMouseEnter={(e) =>
                      ((e.currentTarget as HTMLElement).style.transform = "scale(1.05)")
                    }
                    onMouseLeave={(e) =>
                      ((e.currentTarget as HTMLElement).style.transform = "scale(1)")
                    }
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-5xl">
                    🍛
                  </div>
                )}
                {/* Badge */}
                <span
                  style={{
                    position: "absolute",
                    top: "12px",
                    left: "12px",
                    background: "#39ff14",
                    color: "#000",
                    fontSize: "0.6rem",
                    fontFamily: "var(--font-display)",
                    fontWeight: 900,
                    padding: "2px 8px",
                    borderRadius: "9999px",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                  }}
                >
                  {BADGES[index % BADGES.length]}
                </span>
              </div>

              {/* Content */}
              <div style={{ padding: "1.25rem" }}>
                {/* Veg/Non-veg */}
                <div style={{ marginBottom: "0.5rem" }}>
                  {item.isVeg ? (
                    <span className="badge-veg">
                      <Leaf size={10} /> VEG
                    </span>
                  ) : (
                    <span className="badge-nonveg">
                      <Flame size={10} /> NON-VEG
                    </span>
                  )}
                </div>

                <h3
                  style={{
                    fontFamily: "var(--font-display)",
                    fontWeight: 700,
                    fontSize: "1.2rem",
                    color: "var(--text-primary)",
                    lineHeight: 1.2,
                    marginBottom: "0.375rem",
                  }}
                >
                  {item.name}
                </h3>
                <p
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--text-secondary)",
                    lineHeight: 1.5,
                    marginBottom: "1rem",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {item.description}
                </p>

                {/* Price + Add */}
                <div className="flex items-center justify-between">
                  <div>
                    <div
                      style={{
                        fontSize: "0.65rem",
                        color: "var(--text-muted)",
                        textTransform: "uppercase",
                        letterSpacing: "0.1em",
                      }}
                    >
                      Price
                    </div>
                    <div
                      style={{
                        fontFamily: "var(--font-display)",
                        fontWeight: 900,
                        fontSize: "1.75rem",
                        color: "var(--text-primary)",
                        lineHeight: 1,
                      }}
                    >
                      ₹{item.price}
                    </div>
                  </div>

                  <button
                    onClick={() => handleAdd(item)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.375rem",
                      padding: "0.5rem 1rem",
                      borderRadius: "9999px",
                      fontFamily: "var(--font-display)",
                      fontWeight: 700,
                      fontSize: "0.875rem",
                      letterSpacing: "0.05em",
                      cursor: "pointer",
                      transition: "all 0.2s",
                      border: isInCart(item.id)
                        ? "1px solid rgba(57,255,20,0.4)"
                        : "none",
                      background: isInCart(item.id)
                        ? "rgba(57,255,20,0.15)"
                        : "#39ff14",
                      color: isInCart(item.id) ? "#39ff14" : "#000",
                    }}
                  >
                    <ShoppingCart size={14} />
                    {isInCart(item.id) ? "Added" : "ADD"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile link */}
        <div className="mt-8 text-center sm:hidden">
          <Link href="/menu" className="btn-outline">
            Explore Full Menu <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
