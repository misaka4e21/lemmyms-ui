const draftPrefix = "lemmyms:markdown-draft:";

export function clearMarkdownDrafts(storage = window.localStorage) {
  const keys: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.startsWith(draftPrefix)) keys.push(key);
  }
  for (const key of keys) storage.removeItem(key);
}
