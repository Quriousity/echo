import type { Metadata } from "next";
import TalkApp from "@/components/talk/TalkApp";

export const metadata: Metadata = {
  title: "Talk · ECHO",
  description: "After-work voice chat — speak Korean or English, get answers in English",
};

export default function TalkPage() {
  return <TalkApp />;
}
