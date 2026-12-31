import type { Meta, StoryObj } from '@storybook/react-vite';
import ColumnChart from './ColumnChart';

const meta = {
  title: 'Components/Data/ColumnChart',
  component: ColumnChart,
  args: {
    label: 'Gate runs passed each month',
    target: 90,
    targetLabel: 'target 90%',
    ticks: [100, 75, 50, 25, 0],
    columns: [
      { label: 'Jun', value: null, name: 'June: not measured' },
      { label: 'Jul', value: 83, text: '83%', name: 'July: 83% passed' },
      { label: 'Aug', value: 71, text: '71%', name: 'August: 71% passed', picked: true },
    ],
  },
} satisfies Meta<typeof ColumnChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TwoParts: Story = {
  args: {
    label: 'Parts BELLA lacks',
    size: 'sm',
    form: 'overlap',
    target: undefined,
    targetLabel: undefined,
    ticks: undefined,
    showLabels: false,
    columns: [
      { label: 'Spec', value: 12, text: '12', name: '12 have a spec but no code yet' },
      { label: 'Missing', value: 9, text: '9', name: '9 are not in BELLA' },
    ],
    max: 12,
  },
};
