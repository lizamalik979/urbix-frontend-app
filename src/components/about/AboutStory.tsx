import Image from "next/image";
import type { AboutStat, AboutStory as AboutStoryContent, AboutValue } from "@/lib/about";

const HEADING =
  "font-display text-[36px] leading-[1.05] font-semibold tracking-[-0.8px] text-balance md:text-[56px] md:tracking-[-1.12px]";

/** The admin's company story, beside its photo when there is one. */
export function AboutStory({ story }: { story: AboutStoryContent }) {
  return (
    <section
      aria-labelledby="about-story-title"
      className={`page-container grid gap-10 py-16 md:py-20 lg:gap-16 ${story.image ? "lg:grid-cols-2 lg:items-center" : ""}`}
    >
      {story.image && (
        <div className="relative aspect-4/3 overflow-hidden rounded-[32px] bg-oat lg:aspect-square">
          <Image
            src={story.image}
            alt=""
            fill
            sizes="(min-width: 1440px) 640px, (min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      )}
      <div>
        <h2 id="about-story-title" className={HEADING}>
          {story.title}
        </h2>
        <div className="flex max-w-[680px] flex-col gap-4 pt-6 text-[17px] leading-[1.65] text-espresso/80 md:text-lg">
          {story.paragraphs.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Company figures, exactly as the admin typed them. */
export function AboutStats({ stats }: { stats: AboutStat[] }) {
  return (
    <section aria-label="URBIX in numbers" className="bg-espresso text-white">
      <dl className="page-container flex flex-wrap gap-x-16 gap-y-8 py-12 md:justify-between">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col-reverse justify-end">
            <dt className="pt-1 text-base text-sand">{stat.label}</dt>
            <dd className="font-display text-[40px] leading-tight font-bold tracking-[-1px] md:text-[52px]">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function AboutValues({ values }: { values: AboutValue[] }) {
  return (
    <section aria-labelledby="about-values-title" className="page-container py-16 md:py-20">
      <h2 id="about-values-title" className={HEADING}>
        What we stand for
      </h2>
      <ul className="grid gap-x-10 gap-y-8 pt-10 md:grid-cols-2 lg:grid-cols-3">
        {values.map((value) => (
          <li key={value.title} className="border-t-2 border-rust pt-5">
            <h3 className="font-display text-2xl leading-tight font-semibold">{value.title}</h3>
            {value.description && (
              <p className="pt-2.5 text-[17px] leading-[1.6] text-espresso/75">{value.description}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
