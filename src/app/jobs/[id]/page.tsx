import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecordPage } from "@/components/record-page";
import { findResult, resultParams } from "@/data/prompts";

type Props = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return resultParams("job");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const card = findResult("job", id);
  return {
    title: card ? `${card.title} · Manageaze` : "Job description · Manageaze",
  };
}

export default async function JobPage({ params }: Props) {
  const { id } = await params;
  const card = findResult("job", id);
  if (!card) notFound();
  return <RecordPage kind="job" card={card} />;
}
