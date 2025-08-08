"use client";

import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { Button } from "@/components/ui/button";
import { Menu, Sun, Moon, UserCircle } from "lucide-react";
import { Toaster } from "@/components/ui/toaster";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { theme, setTheme } = useTheme();

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background text-foreground">
        {/* Sidebar - Hidden on small screens */}
        <div className="hidden md:block">
          <AppSidebar />
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col">
          {/* Animated Header with custom height */}
          <motion.header
            role="banner"
            aria-label="Dashboard Header"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            style={{ height: "4.55rem" }} // Custom header height
            className="items-stretch border-b border-border bg-card/50 backdrop-blur-sm flex px-6"
          >
            <SidebarTrigger className="mr-4 md:hidden" />

            {/* Title & Subtitle */}
            <div className="flex-1 flex flex-col justify-center">
              <h1 className="text-lg font-semibold">Post-Quantum Cryptography</h1>
              <p className="text-sm text-muted-foreground">
                Monitor and analyze quantum-resistant security metrics
              </p>
            </div>

            {/* Live Indicator + Controls */}
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 rounded-full bg-success animate-pulse"></div>
              <span className="text-sm text-muted-foreground">Live</span>

              {/* Theme Toggle */}
              <Button
                size="icon"
                variant="ghost"
                aria-label="Toggle Theme"
                onClick={toggleTheme}
              >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </Button>

              {/* User Icon */}
              <UserCircle className="w-8 h-8 text-muted-foreground" />
            </div>
          </motion.header>

          {/* Main Content */}
          <main
            className="flex-1 p-6 overflow-auto"
            role="main"
            aria-label="Dashboard Content"
          >
            {children}
          </main>
        </div>
      </div>

      {/* Toast notifications */}
      <Toaster />
    </SidebarProvider>
  );
}
