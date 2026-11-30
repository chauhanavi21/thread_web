export function matchesVariant(variant, { size, color }) {
  return (!size || variant.size === size) && (!color || variant.color === color);
}
