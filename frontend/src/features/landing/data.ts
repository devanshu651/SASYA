export const systems = [
  {
    id: '01',
    label: 'Temperature & humidity',
    title: 'Temperature and humidity sensor',
    text: 'A sensor inside the storage bay samples the air around the crop. Temperature and relative humidity are separate observations.',
    anchor: [-4.7, 2.15, 1.9],
  },
  {
    id: '02',
    label: 'Ventilation',
    title: 'Automated ventilation',
    text: 'The wall-mounted extraction fan illustrates how a warehouse can move air through a storage bay. Its rotation here is illustrative.',
    anchor: [5.52, 2.06, -2.55],
  },
  {
    id: '03',
    label: 'Crop storage',
    title: 'Crop storage zones',
    text: 'Raised pallets keep grain sacks off the floor. Open produce crates and a clear central aisle separate crop batches and handling routes.',
    anchor: [2.75, 1.05, 1.3],
  },
  {
    id: '04',
    label: 'IoT monitoring',
    title: 'IoT monitoring device',
    text: 'The enclosure houses a controller that can collect sensor readings and report equipment state. This model is independent of a connected device.',
    anchor: [5.35, 1.69, -1.39],
  },
] as const;
export type SystemId = (typeof systems)[number]['id'];
export type ViewerState = 'loading' | 'interactive' | 'static';
export type ViewControls = {
  expanded: boolean;
  reset: number;
  active: SystemId | null;
  onSelect: (id: SystemId) => void;
  onState: (state: ViewerState) => void;
  scroll: { current: number };
};
