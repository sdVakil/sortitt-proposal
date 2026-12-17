"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { LogoMark } from "@/components/logo-mark";
import {
  emptyNoteFor,
  loginHref,
  seeMoreHref,
  matchPrompt,
  promptsFor,
  type Intent,
  type PromptMatch,
} from "@/data/prompts";

const modes: Record<
  Intent,
  {
    label: string;
    summary: string;
    chatLabel: string;
    greeting: string;
    placeholder: string;
  }
> = {
  hire: {
    label: "Hire a Freelancer",
    summary:
      "Describe the work. Manageaze shows five freelancer profiles matched to it.",
    chatLabel: "AI chat for hiring",
    greeting:
      "What do you need to hire? Pick a starting point and I will show five verified freelancers, with name and domain.",
    placeholder: "Describe the work you need",
  },
  apply: {
    label: "Apply for a Job",
    summary:
      "Tell Manageaze the work you want. The chat shows five open jobs you can apply for.",
    chatLabel: "AI chat for jobs",
    greeting:
      "What kind of job are you looking for? Pick a starting point and I will show five open roles.",
    placeholder: "Describe the job you want",
  },
};

export function ProposalHome() {
  const [intent, setIntent] = useState<Intent>("hire");
  const [active, setActive] = useState<PromptMatch | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [documentName, setDocumentName] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const mode = modes[intent];
  const prompts = promptsFor(intent);

  function selectIntent(next: Intent) {
    setIntent(next);
    setActive(null);
    setNote(null);
    setDraft("");
    setDocumentName(null);
    setListening(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  function showMatch(match: PromptMatch) {
    setActive(match);
    setNote(null);
    setDraft("");
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  function submitDraft(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;

    const match = matchPrompt(text, intent);
    if (!match) {
      setActive(null);
      setNote(emptyNoteFor(intent));
      return;
    }

    showMatch(match);
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-white text-sortitt-ink">
      <header className="sticky top-0 z-20 bg-sortitt-dark">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
          <a href="#chat" className="flex items-center gap-2.5">
            <LogoMark />
            <span className="text-lg font-semibold tracking-tight text-white">
              Manageaze
            </span>
          </a>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.focus()}
              className="hidden h-9 items-center rounded-full bg-white px-4 text-sm font-medium text-sortitt-dark sm:inline-flex"
            >
              Start Hiring
            </button>
            <Link
              href="/decision"
              className="inline-flex h-9 items-center rounded-full border border-white/20 px-4 text-sm font-medium text-white"
            >
              Credit
            </Link>
            <Link
              href="/login?mode=signup"
              className="inline-flex h-9 items-center rounded-full bg-sortitt-orange px-4 text-sm font-medium text-white"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </header>

      <main className="relative flex-1 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-24 h-56 w-56 rounded-full bg-sortitt-orange opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[8%] top-16 text-2xl text-sortitt-orange opacity-40"
        >
          +
        </div>

        <div
          id="chat"
          className="relative mx-auto grid w-full max-w-6xl items-start gap-8 px-5 py-10 sm:px-8 sm:py-14 md:grid-cols-[17rem_minmax(0,1fr)] md:gap-10"
        >
          <aside className="md:sticky md:top-24">
            <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Do you want to
            </h1>
            <div
              role="radiogroup"
              aria-label="Do you want to hire a freelancer or apply for a job"
              className="mt-5 flex flex-col gap-2 rounded-2xl border border-sortitt-border bg-white p-2"
            >
              {(Object.keys(modes) as Intent[]).map((key) => {
                const selected = intent === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => selectIntent(key)}
                    className={`flex h-12 items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition-colors ${
                      selected
                        ? "bg-sortitt-orange text-white"
                        : "text-sortitt-ink hover:bg-[rgba(255,92,53,0.08)]"
                    }`}
                  >
                    <span
                      className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 ${
                        selected
                          ? "border-white bg-white"
                          : "border-[rgba(255,92,53,0.45)] bg-white"
                      }`}
                    />
                    {modes[key].label}
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-sm leading-6 text-sortitt-muted">
              {mode.summary}
            </p>
          </aside>

          <section
            aria-label="Manageaze assistant"
            className="rounded-3xl border border-sortitt-border bg-white shadow-[0_16px_50px_rgba(26,36,43,0.06)]"
          >
            <div className="flex items-center gap-3 border-b border-sortitt-border px-5 py-4 sm:px-6">
              <span className="h-2.5 w-2.5 rounded-full bg-sortitt-orange" />
              <div>
                <p className="text-sm font-semibold">Manageaze assistant</p>
                <p className="text-xs text-sortitt-muted">{mode.chatLabel}</p>
              </div>
            </div>

            <div className="flex flex-col gap-5 px-5 py-6 sm:px-6">
              <div className="flex items-start gap-3">
                <AssistantMark />
                <p className="max-w-2xl rounded-2xl rounded-tl-md bg-sortitt-soft px-4 py-3 text-sm leading-6 text-sortitt-ink sm:text-base">
                  {mode.greeting}
                </p>
              </div>

              {active ? (
                <div ref={resultsRef} className="flex flex-col gap-5">
                  <div className="flex justify-end">
                    <p className="max-w-xl rounded-2xl rounded-tr-md bg-sortitt-dark px-4 py-3 text-sm leading-6 text-white sm:text-base">
                      {active.label}
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <AssistantMark />
                    <div className="min-w-0 flex-1">
                      <p className="max-w-2xl rounded-2xl rounded-tl-md bg-sortitt-soft px-4 py-3 text-sm leading-6 text-sortitt-ink sm:text-base">
                        {active.reply}
                      </p>
                      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                        {active.results.map((result, index) => (
                          <li key={result.title}>
                            <Link
                              href={loginHref(
                                intent === "hire" ? "profile" : "job",
                                result.title,
                              )}
                              className="flex h-full flex-col rounded-2xl border border-sortitt-border bg-white p-4 transition-colors hover:border-sortitt-orange"
                            >
                              <div className="mb-4 flex items-center justify-between">
                                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[rgba(255,92,53,0.12)] text-sm font-semibold text-sortitt-orange">
                                  {result.mark}
                                </div>
                                <span className="text-xs font-medium text-sortitt-muted">
                                  {index + 1}
                                </span>
                              </div>
                              <h2 className="text-base font-semibold leading-snug">
                                {result.title}
                              </h2>
                              <p className="mt-2 text-sm font-medium text-sortitt-orange">
                                {result.domain}
                              </p>
                              <p className="mt-3 text-sm leading-5 text-sortitt-muted">
                                {result.detail}
                              </p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <Link
                        href={seeMoreHref(intent, active.id)}
                        className="mt-4 inline-flex h-11 items-center rounded-full bg-sortitt-orange px-5 text-sm font-semibold text-white"
                      >
                        See more
                      </Link>
                    </div>
                  </div>
                </div>
              ) : null}

              {note ? (
                <div className="flex items-start gap-3">
                  <AssistantMark />
                  <p className="max-w-2xl rounded-2xl rounded-tl-md bg-sortitt-soft px-4 py-3 text-sm leading-6 text-sortitt-ink sm:text-base">
                    {note}
                  </p>
                </div>
              ) : null}

              <div>
                <p className="mb-3 text-xs font-medium uppercase tracking-[0.14em] text-sortitt-muted">
                  Prompt suggestions
                </p>
                <div className="flex flex-wrap gap-2">
                  {prompts.map((prompt) => {
                    const selected = active?.id === prompt.id;
                    return (
                      <button
                        key={prompt.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => showMatch(prompt)}
                        className={`rounded-full border px-4 py-2 text-left text-sm font-medium transition-colors ${
                          selected
                            ? "border-sortitt-orange bg-sortitt-orange text-white"
                            : "border-[rgba(255,92,53,0.35)] bg-white text-sortitt-ink hover:bg-[rgba(255,92,53,0.08)]"
                        }`}
                      >
                        {prompt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <form
              onSubmit={submitDraft}
              className="border-t border-sortitt-border px-5 py-4 sm:px-6"
            >
              <label htmlFor="hire-request" className="sr-only">
                {mode.placeholder}
              </label>
              {documentName ? (
                <p className="mb-2 flex items-center gap-2 text-sm text-sortitt-muted">
                  <DocumentIcon />
                  <span className="min-w-0 truncate">{documentName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDocumentName(null);
                      if (fileRef.current) fileRef.current.value = "";
                    }}
                    className="shrink-0 font-medium text-sortitt-orange"
                  >
                    Remove
                  </button>
                </p>
              ) : null}
              <div className="flex items-center gap-1 rounded-full border border-sortitt-border bg-sortitt-soft py-1.5 pr-1.5 pl-1.5">
                <input
                  ref={fileRef}
                  type="file"
                  aria-label="Upload a document"
                  accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.md"
                  className="sr-only"
                  onChange={(event) => {
                    setDocumentName(event.target.files?.[0]?.name ?? null);
                  }}
                />
                <button
                  type="button"
                  aria-label="Upload a document"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sortitt-muted hover:bg-white hover:text-sortitt-orange"
                >
                  <DocumentIcon />
                </button>
                <input
                  ref={inputRef}
                  id="hire-request"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={
                    listening ? "Listening for a voice note" : mode.placeholder
                  }
                  className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-sortitt-muted sm:text-base"
                />
                <button
                  type="button"
                  aria-label={listening ? "Stop voice note" : "Record a voice note"}
                  aria-pressed={listening}
                  onClick={() => setListening((current) => !current)}
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    listening
                      ? "bg-sortitt-orange text-white"
                      : "text-sortitt-muted hover:bg-white hover:text-sortitt-orange"
                  }`}
                >
                  <VoiceIcon />
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center rounded-full bg-sortitt-orange px-4 text-sm font-semibold text-white"
                >
                  Send
                </button>
              </div>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}

function DocumentIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M14 3v5h5M12 17v-5M9.5 14.5 12 12l2.5 2.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function VoiceIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="9"
        y="3"
        width="6"
        height="11"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M6 11a6 6 0 0 0 12 0M12 17v3M8.5 20h7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function AssistantMark() {
  return (
    <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sortitt-orange text-xs font-semibold text-white">
      S
    </span>
  );
}
