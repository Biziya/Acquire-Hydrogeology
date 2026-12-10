import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateStepDurationMinutes, withCalculatedStepDurations } from './airliftDuration.ts';
import type { AirliftStep } from '../types/airlift.types.ts';

const step = (fromTime: string, timeMinutes: number | null = 999): AirliftStep => ({
  id: fromTime, airliftReportId: 'r', sequence: 1, kind: 'start', label: 'Start',
  fromTime, pressureBar: null, timeMinutes, flowRateM3h: 12,
  waterQuality: '', sampleNumber: '', observation: '',
});

test('duration comes from adjacent start times, never the manual value', () => {
  const steps = [step('09:10'), step('10:25')];
  assert.equal(calculateStepDurationMinutes(steps, 0), 75);
  assert.deepEqual(withCalculatedStepDurations(steps).map(s => s.timeMinutes), [75, null]);
  assert.equal(steps[0].timeMinutes, 999);
});

test('midnight rollover gives a positive duration', () => {
  assert.equal(calculateStepDurationMinutes([step('23:50'), step('00:15')], 0), 25);
});

test('missing or invalid time does not create a duration', () => {
  assert.equal(calculateStepDurationMinutes([step(''), step('12:00')], 0), null);
  assert.equal(calculateStepDurationMinutes([step('25:00'), step('12:00')], 0), null);
  assert.equal(calculateStepDurationMinutes([step('11:00'), step('')], 0), null);
  assert.equal(calculateStepDurationMinutes([step('11:00')], 0), null);
});

test('identical times produce zero minutes rather than blank', () => {
  assert.equal(calculateStepDurationMinutes([step('10:00'), step('10:00')], 0), 0);
});
