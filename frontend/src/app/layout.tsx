import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "AI-Assisted QA Automation Workbench",
  description: "QA-first workflow assistant with OpenAI support",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
