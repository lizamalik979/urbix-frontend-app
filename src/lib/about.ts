/**
 * Shapes for the "About Us" page (/about). Its copy is managed by the admin and comes from the URBIX API
 * (see getAboutContent in catalog-api.ts); nothing here is content.
 */

export const ABOUT_PATH = "/about";

export type AboutHero = {
  eyebrow: string | null;
  title: string;
  description: string | null;
  image: string | null;
};

export type AboutStory = {
  title: string;
  /** One entry per paragraph; at least one. */
  paragraphs: string[];
  image: string | null;
};

export type AboutStat = { value: string; label: string };

export type AboutValue = { title: string; description: string | null };

export type AboutContent = {
  hero: AboutHero | null;
  story: AboutStory | null;
  stats: AboutStat[];
  values: AboutValue[];
};
