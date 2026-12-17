import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoMark } from "@/components/logo-mark";
import {
  findPrompt,
  hirePrompts,
  jobPrompts,
  listForPrompt,
  slugify,
} from "@/data/prompts";

type Props = {
  params: Promise<{ kind: string; id: string }>;
};

export function generateStaticParams() {
  return [
    ...hirePrompts.map((prompt) => ({ kind: "profiles", id: prompt.id })),
    ...jobPrompts.map((prompt) => ({ kind: "jobs", id: prompt.id })),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { kind, id } = await params;
  const recordKind = kind === "jobs" ? "job" : "profile";
  const prompt = kind === "profiles" || kind === "jobs" ? findPrompt(recordKind, id) : undefined;
  const title =
    kind === "jobs" ? "More job posts" : "More freelancer profiles";
  return { title: prompt ? `${title} · Manageaze` : "Manageaze" };
}

export default async function BrowsePage({ params }: Props) {
  const { kind, id } = await params;
  if (kind !== "profiles" && kind !== "jobs") notFound();

  const recordKind = kind === "jobs" ? "job" : "profile";
  const prompt = findPrompt(recordKind, id);
  if (!prompt) notFound();

  const cards = listForPrompt(recordKind, id);
  const isJob = recordKind === "job";

  return (
    <div className="flex min-h-full flex-1 flex-col bg-white text-sortitt-ink">
      <header className="bg-sortitt-dark">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark />
            <span className="text-lg font-semibold tracking-tight text-white">
              Manageaze
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12 sm:px-8">
        <p className="text-sm font-medium text-sortitt-orange">
          {isJob ? "More job posts" : "More freelancer profiles"}
        </p>
        <h1 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
          {prompt.label}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-sortitt-muted">
          {isJob
            ? "Open a job post to read the description."
            : "Open a profile to see the freelancer."}
        </p>

        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <li key={card.title}>
              <Link
                href={`/${isJob ? "jobs" : "profiles"}/${slugify(card.title)}`}
                className="flex h-full flex-col rounded-2xl border border-sortitt-border bg-white p-4 transition-colors hover:border-sortitt-orange"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[rgba(255,92,53,0.12)] text-sm font-semibold text-sortitt-orange">
                  {card.mark}
                </div>
                <h2 className="text-base font-semibold leading-snug">
                  {card.title}
                </h2>
                <p className="mt-2 text-sm font-medium text-sortitt-orange">
                  {card.domain}
                </p>
                <p className="mt-3 text-sm leading-5 text-sortitt-muted">
                  {card.detail}
                </p>
              </Link>
            </li>
          ))}
        </ul>

        <Link
          href="/"
          className="mt-10 inline-flex text-sm font-medium text-sortitt-orange"
        >
          Back to matches
        </Link>
      </main>
    </div>
  );
}
