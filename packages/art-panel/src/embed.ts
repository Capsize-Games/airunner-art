import { AirunnerArtSettings } from "./element/AirunnerArtSettings";

const TAG = "airunner-art-settings";

if (!customElements.get(TAG)) {
  customElements.define(TAG, AirunnerArtSettings);
}

export { AirunnerArtSettings };
