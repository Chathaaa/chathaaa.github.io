import { mount as decimalBlocks } from "./decimal-blocks.js";
import { mount as rack } from "./rack.js";
import { mount as tenFrame } from "./ten-frame.js";
import { mount as cube } from "./cube.js";
import { mount as protractor } from "./protractor.js";
import { mountReflection, mountDilation } from "./transformations.js";
import { mount as quadratic } from "./quadratic.js";
import { mount as regions } from "./regions.js";
import { mount as ruler } from "./ruler.js";
export const registry = { rack: rack, "ten-frame": tenFrame, cube, protractor };
registry["decimal-blocks"] = decimalBlocks;
registry["isometric-reflection"] = mountReflection;
registry["radial-dilation"] = mountDilation;
registry.quadratic = quadratic;
registry.regions = regions;
registry.ruler = ruler;
const mounted = new WeakMap();
export function mountWidget(root, type, options = {}) {
  if (!registry[type]) throw new Error(`Unknown widget: ${type}`);
  mounted.get(root)?.destroy();
  const instance = registry[type](root, options);
  mounted.set(root, instance);
  return {
    reset: () => instance.reset(),
    getState: () => instance.getState(),
    destroy: () => {
      if (mounted.get(root) === instance) {
        instance.destroy();
        mounted.delete(root);
      }
    },
  };
}
