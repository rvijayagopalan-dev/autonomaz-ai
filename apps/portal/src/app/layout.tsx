import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "AutonomaZ AI — Intelligence into Execution",
  description: "Your secure AI workspace for research, enterprise intelligence and autonomous execution.",
  applicationName: "AutonomaZ AI"
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}