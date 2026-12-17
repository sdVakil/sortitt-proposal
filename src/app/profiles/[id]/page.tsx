import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecordPage } from "@/components/record-page";
import { findResult, resultParams } from "@/data/prompts";

type Props = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return resultParams("profile");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const card = findResult("profile", id);
  return {
    title: card ? `${card.title} · Manageaze` : "Freelancer profile · Manageaze",
  };
}

export default async function ProfilePage({ params }: Props) {
  const { id } = await params;
  const card = findResult("profile", id);
  if (!card) notFound();
  return <RecordPage kind="profile" card={card} />;
}
