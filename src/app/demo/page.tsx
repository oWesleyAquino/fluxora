import type { Metadata } from "next";
import { ExperiencePicker } from "@/components/demo/experience-picker";

export const metadata: Metadata = {
  title: "Escolher experiência",
};

export default function DemoPage() {
  return <ExperiencePicker />;
}
