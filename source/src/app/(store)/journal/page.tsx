import { T } from "@/components/I18n";
import type { Metadata } from "next";
import { getPosts } from "@/lib/catalog";
import { PostCard } from "@/components/store/PostCard";
import { getSetting } from "@/lib/settings";
import { Empty } from "@/components/ui";
export const metadata: Metadata = { title: "Journal", description: "Korean skincare guides for Bangladesh: routines, ingredients and tools, explained simply.", alternates: { canonical: "/journal" } };
export default async function Page() { const [posts, { journalTitle }] = await Promise.all([getPosts(60), getSetting("content")]); return <div className="shell pt-14"><h1 className="display-lg mb-12"><T>{journalTitle}</T></h1>{posts.length ? <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">{posts.map((p) => <PostCard key={p.id} p={p} />)}</div> : <Empty title="No articles yet" body="We’re writing. Come back soon." />}</div>; }
