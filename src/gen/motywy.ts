// Wszystkie bryły do widoków cudów świata: budowle ludzi i twory natury.
import { NATURA } from './motywyNatury';
import { BUDOWLE, type Model } from './motywyBudowle';
export const MOTYWY: Record<string, () => Model> = { ...BUDOWLE, ...NATURA };
