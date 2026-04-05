import type { Metadata } from "next";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { Navbar } from "@/components/layout/Navbar";
// Footer intentionally removed — not rendered on any page
import "@/app/globals.css";

export const metadata: Metadata = {
  title:       "Swaad Garma Garam — Authentic Home-Style Food",
  description: "Order fresh, home-style meals delivered hot to your door. Kolkata's favourite comfort food.",
  keywords:    "Swaad Garma Garam, food delivery, Kolkata, home-style, COD",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          {/*
            Navbar is rendered here so it appears on public pages.
            Admin and Delivery layouts have their own wrapper divs
            (height: 100vh, overflow: hidden) which prevent this Navbar
            from showing inside the portal panels — that's intentional.
          */}
          <Navbar />
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                background: "var(--bg-card)",
                color:      "var(--text-primary)",
                border:     "1px solid var(--border)",
                fontSize:   "0.875rem",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
