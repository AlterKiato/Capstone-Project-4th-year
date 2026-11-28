"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { getGuideAnswerAction } from "@/lib/actions/chatbot-guide.action";
import type { GuideQuestion, GuideResult } from "@/types/chatbot-guide";

type GuideCategory = "Getting started" | "Research projects" | "Submissions and revisions" | "Research repository" | "Account and notifications";

const categoryForTopic: Record<GuideQuestion["id"], GuideCategory | "Other"> = {
    "student-project": "Research projects",
    "student-submission": "Submissions and revisions",
    "student-revision": "Submissions and revisions",
    "adviser-groups": "Getting started",
    "adviser-review": "Submissions and revisions",
    "adviser-feedback": "Submissions and revisions",
    "admin-users": "Account and notifications",
    "admin-groups": "Account and notifications",
    "admin-publication": "Research repository",
    "admin-reports": "Account and notifications",
    "repository": "Research repository",
    "notifications": "Account and notifications",
    "human-help": "Account and notifications",
};

const categories: (GuideCategory | "All topics")[] = [
    "All topics",
    "Getting started",
    "Research projects",
    "Submissions and revisions",
    "Research repository",
    "Account and notifications",
];

export default function ChatbotGuide({ questions }: { questions: GuideQuestion[] }) {
    const [category, setCategory] = useState<GuideCategory | "All topics">("All topics");
    const [results, setResults] = useState<Record<string, GuideResult>>({});
    const [pendingId, setPendingId] = useState<GuideQuestion["id"] | null>(null);
    const [, startTransition] = useTransition();

    function loadTopic(topicId: GuideQuestion["id"]) {
        if (results[topicId] || pendingId === topicId) return;
        setPendingId(topicId);
        startTransition(async () => {
            try {
                const answer = await getGuideAnswerAction({ topicId });
                setResults(current => ({ ...current, [topicId]: answer }));
            } catch {
                setResults(current => ({
                    ...current,
                    [topicId]: { success: false, mode: "unavailable", message: "System guidance is unavailable. Please try again later or contact your Admin." },
                }));
            } finally {
                setPendingId(current => current === topicId ? null : current);
            }
        });
    }

    const matchingQuestions = questions.filter(question => {
        const topicCategory = categoryForTopic[question.id];
        return category === "All topics" || topicCategory === category;
    });

    return (
        <div className="guide-help-center">
            <div className="guide-help-layout">
                <nav className="guide-topic-nav" aria-label="Guide topics">
                    <h2>Topics</h2>
                    <div className="guide-topic-list">
                        {categories.map(label => {
                            const count = label === "All topics"
                                ? questions.length
                                : questions.filter(question => categoryForTopic[question.id] === label).length;
                            if (label !== "All topics" && count === 0) return null;
                            return (
                                <button
                                    key={label}
                                    type="button"
                                    aria-pressed={category === label}
                                    onClick={() => setCategory(label)}
                                >
                                    <span>{label}</span>
                                    <span className="guide-topic-count" aria-label={`${count} questions`}>{count}</span>
                                </button>
                            );
                        })}
                    </div>
                </nav>

                <section className="guide-question-area" aria-labelledby="guide-questions">
                    <div className="guide-question-heading">
                        <h2 id="guide-questions">{category === "All topics" ? "All questions" : category}</h2>
                        <p>{matchingQuestions.length} {matchingQuestions.length === 1 ? "question" : "questions"}</p>
                    </div>
                    {matchingQuestions.length ? (
                        <div className="guide-faq-list">
                            {matchingQuestions.map(question => {
                                const result = results[question.id];
                                return (
                                    <details
                                        className="guide-faq"
                                        key={question.id}
                                        onToggle={event => {
                                            if (event.currentTarget.open) loadTopic(question.id);
                                        }}
                                    >
                                        <summary>
                                            <span>{question.question}</span>
                                            <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20">
                                                <path d="m5 7.5 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                        </summary>
                                        <div className="guide-answer" aria-live="polite" aria-busy={pendingId === question.id}>
                                            {pendingId === question.id ? <p>Loading verified guidance…</p> : result ? (
                                                <>
                                                    {result.success ? (
                                                        <>
                                                            <p className="record-text">{result.topic.answer}</p>
                                                            {result.topic.links.map(link => (
                                                                <p key={link.href}><Link className="context-detail" href={link.href}>{link.label}</Link></p>
                                                            ))}
                                                        </>
                                                    ) : <p role="status">{result.message}</p>}
                                                </>
                                            ) : <p>Open this question to load its reviewed guidance.</p>}
                                        </div>
                                    </details>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="guide-empty" role="status">
                            <h3>No matching questions</h3>
                            <p>Choose another topic.</p>
                        </div>
                    )}
                </section>
            </div>

            <aside className="guide-limitations" aria-labelledby="guide-limitations">
                <h2 id="guide-limitations">Guide limitations</h2>
                <p>This guide provides instructions for using the system&apos;s features. It does not replace academic guidance, research evaluations or official Adviser feedback.</p>
                <p>For research-related concerns, consult your Adviser. For account, access or technical concerns, contact your Administrator.</p>
            </aside>
        </div>
    );
}
