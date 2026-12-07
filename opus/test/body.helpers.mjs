// Shared bits for the body's tests (not a test file itself).
export * from '../src/sys/body/api.js';
import { addNightmares } from '../src/sys/body/mind.js';
export const addNightmaresForTest = (g) => addNightmares(g);
