import { registerEffect } from '../registry';
import { blackoutDefinition } from './blackout';
import { colorDefinition } from './color';
import { fadeDefinition } from './fade';
import { fireDefinition } from './fire';
import { flashDefinition } from './flash';

export function registerBuiltinEffects() {
  registerEffect(colorDefinition);
  registerEffect(fadeDefinition);
  registerEffect(flashDefinition);
  registerEffect(fireDefinition);
  registerEffect(blackoutDefinition);
}
