"use client";

import { Button } from "@/components/ui/button";

interface LanguageToggleProps {
    currentLang: "en" | "bn";
    onToggle: (lang: "en" | "bn") => void;
    className?: string;
}

export function LanguageToggle({ currentLang, onToggle, className = "" }: LanguageToggleProps) {
    return (
        <Button
            variant="outline"
            size="sm"
            onClick={() => onToggle(currentLang === "en" ? "bn" : "en")}
            className={className}
        >
            {currentLang === "en" ? "বাংলা" : "English"}
        </Button>
    );
}
