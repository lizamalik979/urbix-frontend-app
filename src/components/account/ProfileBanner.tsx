import { firstNameOf, formatMonthYear, formatPhone, initialsOf, type Profile } from "@/lib/account";

export type BannerStat = { value: string; label: string };

/** The overview's sand banner: initials, greeting, contact details and a few counts. */
export function ProfileBanner({ profile, stats }: { profile: Profile; stats: BannerStat[] }) {
  const since = formatMonthYear(profile.createdAt);
  const details = [profile.email, profile.phone && formatPhone(profile.phone), since && `Member since ${since}`].filter(
    Boolean,
  );

  return (
    <section
      aria-label="Your profile"
      className="flex flex-col gap-6 rounded-[28px] bg-sand px-6 py-7 md:flex-row md:items-center md:gap-7 md:px-10 md:py-9"
    >
      <div className="flex min-w-0 flex-1 items-center gap-5 md:gap-7">
        <span
          aria-hidden
          className="flex size-[72px] shrink-0 items-center justify-center rounded-full border-4 border-white bg-rust font-display text-[26px] font-semibold text-white md:size-24 md:text-[34px]"
        >
          {initialsOf(profile.name)}
        </span>
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="font-display text-[32px] leading-tight font-semibold tracking-[-0.96px] break-words md:text-5xl">
            Namaste, {firstNameOf(profile.name)}
          </h1>
          {details.length > 0 && (
            <p className="text-[15px] break-words md:text-[17px]">{details.join("  ·  ")}</p>
          )}
        </div>
      </div>
      {stats.length > 0 && (
        <dl className="grid shrink-0 grid-cols-3 gap-3.5">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col-reverse gap-0.5 rounded-[20px] bg-white px-4 py-4 md:w-[150px] md:px-6 md:py-[18px]"
            >
              <dt className="text-[13px] font-medium md:text-[14px]">{stat.label}</dt>
              <dd className="font-display text-[24px] font-semibold md:text-[30px]">{stat.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
