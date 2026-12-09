// Figma snapshots store pixel sizes, while live controls use the product scale.
export function typeSize(px) {
 if (!Number.isFinite(px)) return undefined;
 if (px <= 13) return 'var(--type-caption)';
 if (px <= 15) return 'var(--type-body)';
 if (px < 18) return 'var(--type-heading)';
 return 'var(--type-title)';
}
