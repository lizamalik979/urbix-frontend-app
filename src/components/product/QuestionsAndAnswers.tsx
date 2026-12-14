import type { Question } from "@/lib/product-detail";
import { OutlinePillButton, SectionTitle } from "./SectionTitle";

export function QuestionsAndAnswers({ questions }: { questions: Question[] }) {
  return (
    <section aria-labelledby="questions-title" className="page-container flex flex-col gap-6 pt-20 pb-6 leading-[1.3]">
      <SectionTitle
        id="questions-title"
        eyebrow="GOOD TO KNOW"
        title="Questions & Answers"
        action={<OutlinePillButton>Ask a question</OutlinePillButton>}
      />
      {questions.length > 0 && (
        <ul className="grid gap-5 md:grid-cols-2">
          {questions.map((q) => (
            <li key={q.id} className="flex flex-col gap-2.5 rounded-[22px] bg-ivory px-6 py-[26px] md:px-7">
              <h3 className="font-display text-[21px] font-semibold">{q.question}</h3>
              <p className="text-[17px] leading-[26px]">{q.answer}</p>
              <p className="text-[14px]">
                {q.answeredBy} · {q.answeredAgo}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
