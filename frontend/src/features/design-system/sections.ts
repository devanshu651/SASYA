export const groups = [
  {
    label: 'Foundations',
    items: [
      ['identity', 'Brand identity'],
      ['colour', 'Colour palette'],
      ['type', 'Typography'],
      ['spacing', 'Spacing system'],
    ],
  },
  {
    label: 'Components',
    items: [
      ['buttons', 'Buttons & interactions'],
      ['forms', 'Forms & inputs'],
      ['metrics', 'Cards & metrics'],
      ['status', 'Status indicators'],
      ['tables', 'Tables'],
      ['feedback', 'Dialogs & notifications'],
    ],
  },
  {
    label: 'Patterns',
    items: [
      ['warehouse', 'Warehouse components'],
      ['states', 'Loading & empty states'],
      ['themes', 'Theme testing'],
      ['responsive', 'Responsive behaviour'],
    ],
  },
] as const;
export const sections = groups.flatMap(
  (g) => [...g.items] as (readonly [string, string])[],
);
