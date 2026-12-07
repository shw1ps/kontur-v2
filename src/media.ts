export function media(name: string) {
  return import.meta.env.BASE_URL + 'media/' + name + '.webp';
}
