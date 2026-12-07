/** Resolve public files for both localhost and the repository's Pages subpath. */
export function publicAsset(path: string): string {
  return import.meta.env.BASE_URL + path.replace(/^\//, '');
}
