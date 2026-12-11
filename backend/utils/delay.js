import { randomInt } from 'crypto';

const DELAY_MS = Number(process.env.DELAY_MS) || 300;
const CHAOS_RATE = Number(process.env.CHAOS_RATE) || 0;
const CHAOS_SEVERITY = process.env.CHAOS_SEVERITY || 'error';

export async function artificialDelay() {
  if (DELAY_MS > 0) {
    await new Promise(resolve => setTimeout(resolve, DELAY_MS));
  }
}

export function maybeChaos() {
  if (CHAOS_RATE > 0 && Math.random() < CHAOS_RATE) {
    const severity = CHAOS_SEVERITY;
    if (severity === 'timeout') {
      throw new Error('NETWORK_TIMEOUT');
    }
    if (severity === 'error') {
      const status = [500, 502, 503, 504][randomInt(0, 4)];
      const error = new Error('CHAOS_ERROR');
      error.status = status;
      throw error;
    }
  }
}

export function getDelayMs() {
  return DELAY_MS;
}