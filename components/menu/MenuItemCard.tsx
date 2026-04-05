"use client";

import Image from "next/image";
import { ShoppingCart, Plus, Minus, Leaf, Flame, AlertCircle } from "lucide-react";
import { MenuItem } from "@/types";
import { useCartStore } from "@/store/cartStore";
import toast from "react-hot-toast";

interface MenuItemCardProps {
  item: MenuItem;
}

export function MenuItemCard({ item }: MenuItemCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const isInCart = useCartStore((s) => s.isInCart);
  const getQty = useCartStore((s) => s.getItemQuantity);

  const inCart = isInCart(item.id);
  const qty = getQty(item.id);

  const handleAdd = () => {
    if (!item.isAvailable) return;
    addItem(item);
    toast.success(`${item.name} added!`, { icon: "🛒", duration: 1500 });
  };

  const handleIncrease = () => updateQuantity(item.id, qty + 1);
  const handleDecrease = () => {
    if (qty <= 1) {
      removeItem(item.id);
      toast(`${item.name} removed`, { icon: "🗑️", duration: 1500 });
    } else {
      updateQuantity(item.id, qty - 1);
    }
  };

  return (
    <div
      style={{
        background: "var(--bg-card)",
        border: `1px solid ${inCart ? "rgba(57,255,20,0.3)" : "var(--border)"}`,
        borderRadius: "1.25rem",
        overflow: "hidden",
        transition: "border-color 0.25s, box-shadow 0.25s",
        boxShadow: inCart
          ? "0 0 12px rgba(57,255,20,0.12)"
          : "var(--shadow)",
        position: "relative",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Image area */}
      <div
        style={{
          position: "relative",
          height: "180px",
          background: "var(--bg-card-hover)",
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            alt={item.name}
            fill
            className="object-cover"
            style={{ transition: "transform 0.4s" }}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "3rem",
            }}
          >
            🍛
          </div>
        )}

        {/* Availability badge */}
        <span
          style={{
            position: "absolute",
            top: "10px",
            left: "10px",
            display: "inline-flex",
            alignItems: "center",
            gap: "4px",
            fontSize: "0.6rem",
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            padding: "3px 8px",
            borderRadius: "9999px",
            background: item.isAvailable
              ? "rgba(34,197,94,0.2)"
              : "rgba(107,114,128,0.2)",
            color: item.isAvailable ? "#4ade80" : "#9ca3af",
            border: `1px solid ${item.isAvailable ? "rgba(34,197,94,0.3)" : "rgba(107,114,128,0.3)"}`,
          }}
        >
          <span
            style={{
              width: "5px",
              height: "5px",
              borderRadius: "50%",
              background: item.isAvailable ? "#4ade80" : "#9ca3af",
            }}
          />
          {item.isAvailable ? "Available" : "Sold Out"}
        </span>

        {/* Sold-out overlay */}
        {!item.isAvailable && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(0,0,0,0.55)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 900,
                fontSize: "1.1rem",
                color: "#9ca3af",
                letterSpacing: "0.15em",
                textTransform: "uppercase",
              }}
            >
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div
        style={{
          padding: "1rem",
          display: "flex",
          flexDirection: "column",
          flex: 1,
        }}
      >
        {/* Veg indicator */}
        <div style={{ marginBottom: "0.4rem" }}>
          {item.isVeg ? (
            <span className="badge-veg">
              <Leaf size={9} /> VEG
            </span>
          ) : (
            <span className="badge-nonveg">
              <Flame size={9} /> NON-VEG
            </span>
          )}
        </div>

        <h3
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 700,
            fontSize: "1.1rem",
            color: "var(--text-primary)",
            lineHeight: 1.2,
            marginBottom: "0.3rem",
          }}
        >
          {item.name}
        </h3>

        <p
          style={{
            fontSize: "0.78rem",
            color: "var(--text-secondary)",
            lineHeight: 1.5,
            flex: 1,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            marginBottom: "0.75rem",
          }}
        >
          {item.description}
        </p>

        {/* Price + Cart action */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: "auto",
          }}
        >
          <div>
            <div
              style={{
                fontSize: "0.6rem",
                color: "var(--text-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
              }}
            >
              PRICE
            </div>
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 900,
                fontSize: "1.6rem",
                color: "var(--text-primary)",
                lineHeight: 1,
              }}
            >
              ₹{item.price}
            </div>
          </div>

          {/* Cart controls */}
          {!item.isAvailable ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "4px",
                fontSize: "0.75rem",
                color: "#9ca3af",
              }}
            >
              <AlertCircle size={13} /> Unavailable
            </div>
          ) : inCart ? (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0",
                background: "rgba(57,255,20,0.12)",
                border: "1px solid rgba(57,255,20,0.35)",
                borderRadius: "9999px",
                overflow: "hidden",
              }}
            >
              <button
                onClick={handleDecrease}
                style={{
                  width: "32px",
                  height: "32px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#39ff14",
                  cursor: "pointer",
                  border: "none",
                  background: "transparent",
                  transition: "background 0.15s",
                }}
                onMouseEnter={(e) =>
                  ((e.currentTarget as HTMLElement).style.background = "rgba(57,255,20,0.15)")
                }
                onMouseLeave={(e) =>
                  ((e.currentTarget as HTMLElement).style.background = "transparent")
                }
              >
                <Minus size={13} />
              </button>
              <span
                style={{
                  minWidth: "24px",
                  textAlign: "center",
                  fontFamily: "var(--font-display)",
                  fontWeight: 800,
                  fontSize: "1rem",
                  color: "#39ff14",
                }}
              >
                {qty}
              </span>
              <button
                onClick={handleIncrease}
                style={{
                  width: "32px",
                  height: "32px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#39ff14",
                  cursor: "pointer",
                  border: "none",
                  background: "transparent",
                  transition: "background 0.15s",
                }}
                onMouseEnter={(e) =>
                  ((e.currentTarget as HTMLElement).style.background = "rgba(57,255,20,0.15)")
                }
                onMouseLeave={(e) =>
                  ((e.currentTarget as HTMLElement).style.background = "transparent")
                }
              >
                <Plus size={13} />
              </button>
            </div>
          ) : (
            <button
              onClick={handleAdd}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "0.45rem 1rem",
                borderRadius: "9999px",
                background: "#39ff14",
                color: "#000",
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: "0.85rem",
                letterSpacing: "0.04em",
                cursor: "pointer",
                border: "none",
                transition: "all 0.2s",
              }}
              onMouseEnter={(e) =>
                ((e.currentTarget as HTMLElement).style.background = "#2ecc10")
              }
              onMouseLeave={(e) =>
                ((e.currentTarget as HTMLElement).style.background = "#39ff14")
              }
            >
              <ShoppingCart size={13} /> ADD
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
