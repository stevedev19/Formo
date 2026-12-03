import type { Metadata } from "next";
import AppHome from "@/components/app/AppHome";

export const metadata: Metadata = { title: "Home · Formo" };

export default function Page() {
  return <AppHome />;
}
