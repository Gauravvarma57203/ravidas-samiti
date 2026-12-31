import Image from "next/image";
import Link from "next/link";
import type { Lang } from "@/lib/content";
import { pick, showDay, type Post } from "@/lib/store";

// Where each kind of post opens, and the page it belongs to.
export const PLACE: Record<Post["kind"], [string, string]> = { event: ["calendar", "events/calendar"], news: ["news", "events/news"], story: ["stories", "services/stories"], achiever: ["achievers", "services/achievers"] };

export default function Posts({ lang, list }: { lang: Lang; list: Post[] }) {
  return (
    <ul className="posts">
      {list.map((p) => (
        <li key={p.id}>
          <Link href={`/${lang}/events/${PLACE[p.kind][0]}/${p.id}`}>
            <time dateTime={p.day}>{showDay(p.day, lang)}</time>
            <div><h2>{pick(p, "title", lang)}</h2>{p.place_hi && <p>{pick(p, "place", lang)}</p>}</div>
            {p.photo_id && <div className="thumb"><Image src={`/media/${p.photo_id}`} alt="" fill sizes="240px" /></div>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
