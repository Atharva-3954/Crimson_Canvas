import { createClient } from "@supabase/supabase-js";
import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

const PUBLIC_STATIC_ROUTES: ReadonlyArray<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/shop", changeFrequency: "daily", priority: 0.9 },
  { path: "/about", changeFrequency: "monthly", priority: 0.7 },
  { path: "/projects", changeFrequency: "monthly", priority: 0.7 },
  { path: "/services", changeFrequency: "monthly", priority: 0.7 },
  { path: "/team", changeFrequency: "monthly", priority: 0.6 },
  { path: "/reviews", changeFrequency: "weekly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.7 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  if (!siteUrl) {
    return [];
  }

  const staticEntries: MetadataRoute.Sitemap = PUBLIC_STATIC_ROUTES.map(
    (entry) => ({
      url: `${siteUrl}${entry.path === "/" ? "" : entry.path}`,
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
    })
  );

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return staticEntries;
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase
      .from("products")
      .select("slug, updated_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error || !data) {
      return staticEntries;
    }

    const productEntries: MetadataRoute.Sitemap = data
      .filter(
        (row) => typeof row.slug === "string" && row.slug.trim().length > 0
      )
      .map((row) => ({
        url: `${siteUrl}/shop/${encodeURIComponent(row.slug as string)}`,
        lastModified: row.updated_at
          ? new Date(row.updated_at as string)
          : undefined,
        changeFrequency: "weekly",
        priority: 0.8,
      }));

    return [...staticEntries, ...productEntries];
  } catch {
    return staticEntries;
  }
}
