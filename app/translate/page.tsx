import type { Metadata } from "next";
import EchoApp from "@/components/EchoApp";

export const metadata: Metadata = {
  title: "Translate · ECHO",
  description: "Live Korean · English · Chinese · Japanese interpreting, side by side",
};

export default function TranslatePage() {
  return <EchoApp />;
}
