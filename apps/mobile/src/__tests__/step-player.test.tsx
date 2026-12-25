import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import { StepPlayer } from '@/features/lineups/components/step-player';

jest.mock('@/lib/kv', () => ({ kv: { getItem: () => null, setItem: () => {}, removeItem: () => {} } }));

const steps = ['First', 'Second'].map((en, i) => ({ id: `s${i}`, position: i + 1, instruction: { en } }));

test('steps move forward, then start again from the last one', async () => {
  await render(<StepPlayer steps={steps} />);
  expect(screen.getByText('First')).toBeTruthy();
  expect(screen.getByText('Step 1 of 2')).toBeTruthy();

  await fireEvent.press(screen.getByText('Next step'));
  expect(screen.getByText('Second')).toBeTruthy();

  await fireEvent.press(screen.getByText('Start again'));
  expect(screen.getByText('First')).toBeTruthy();
});
