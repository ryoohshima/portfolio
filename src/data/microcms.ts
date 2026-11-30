import type { Project } from "./projects";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function webUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function parseProject(value: unknown): Project {
  if (!isRecord(value) || typeof value.id !== "string" ||
      !/^[a-zA-Z0-9_-]+$/.test(value.id) ||
      typeof value.title !== "string" || !value.title.trim() ||
      typeof value.description !== "string" || !value.description.trim()) {
    throw new Error("microCMS: invalid project id, title or description");
  }
  for (const field of ["longDescription"] as const) {
    if (value[field] != null && typeof value[field] !== "string") {
      throw new Error(`microCMS: invalid ${field} (${value.id})`);
    }
  }
  if (value.skills != null &&
      !(Array.isArray(value.skills) && value.skills.every((skill) => typeof skill === "string"))) {
    throw new Error(`microCMS: invalid skills (${value.id})`);
  }
  for (const field of ["url", "github"] as const) {
    if (value[field] != null && value[field] !== "" && !webUrl(value[field])) {
      throw new Error(`microCMS: invalid ${field} (${value.id})`);
    }
  }
  let image: Project["image"];
  if (value.image != null) {
    if (!isRecord(value.image) || !webUrl(value.image.url) ||
        new URL(value.image.url).hostname !== "images.microcms-assets.io" ||
        new URL(value.image.url).protocol !== "https:") {
      throw new Error(`microCMS: invalid image (${value.id})`);
    }
    image = { url: value.image.url };
  }
  return {
    slug: value.id,
    title: value.title,
    description: value.description,
    longDescription: typeof value.longDescription === "string" ? value.longDescription : undefined,
    url: typeof value.url === "string" ? value.url : undefined,
    github: typeof value.github === "string" ? value.github : undefined,
    tags: value.skills,
    image,
  };
}

export async function fetchProjects(serviceDomain: string, apiKey: string): Promise<Project[]> {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(serviceDomain)) {
    throw new Error("microCMS: invalid service domain");
  }
  const projects: Project[] = [];
  const slugs = new Set<string>();
  let totalCount = 0;
  do {
    const endpoint = new URL(`https://${serviceDomain}.microcms.io/api/v1/projects`);
    endpoint.searchParams.set("limit", "100");
    endpoint.searchParams.set("orders", "-createdAt");
    endpoint.searchParams.set("offset", String(projects.length));
    const response = await fetch(endpoint, {
      headers: { "X-MICROCMS-API-KEY": apiKey },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`microCMS: projects request failed (${response.status})`);
    const data: unknown = await response.json();
    if (!isRecord(data) || !Array.isArray(data.contents) ||
        !Number.isSafeInteger(data.totalCount) || typeof data.totalCount !== "number" || data.totalCount < 0) {
      throw new Error("microCMS: invalid list response");
    }
    totalCount = data.totalCount;
    if (data.contents.length === 0 && projects.length < totalCount) {
      throw new Error("microCMS: incomplete projects response");
    }
    for (const content of data.contents) {
      const project = parseProject(content);
      if (slugs.has(project.slug)) throw new Error(`microCMS: duplicate content id (${project.slug})`);
      slugs.add(project.slug);
      projects.push(project);
    }
  } while (projects.length < totalCount);
  return projects;
}
