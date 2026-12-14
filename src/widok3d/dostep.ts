import { TEST } from '../version';

// Frozen on TEST. Keep the renderer and its opt-in URL for a future decision.
const EKSPERYMENT_WLACZONY = false;

export const widok3dAktywny = EKSPERYMENT_WLACZONY && TEST && new URLSearchParams(location.search).get('widok') === '3d';
