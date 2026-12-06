import { createRoot, type Root } from "react-dom/client";
import { ArtSettingsPanel } from "../ArtSettingsPanel";
import panelCss from "../panel.css?inline";
import { reconcile, withDefaults } from "../settings";
import type { ArtFieldName, ArtOptions, ArtSettings } from "../types";
import { loadOptions } from "./loadOptions";
import { loadStored, saveStored } from "./storage";

export const CHANGE_EVENT = "settings-change";

/**
 * `<airunner-art-settings options-url="/api/art/options"
 * storage-key="my-app-art" hide-fields="num_images seed">`. Read or
 * set `.value`; listen for `settings-change` (detail: the new
 * settings).
 */
export class AirunnerArtSettings extends HTMLElement {
  static observedAttributes = ["options-url", "hide-fields"];

  #root: Root | null = null;
  #options: ArtOptions | null = null;
  #settings: ArtSettings = withDefaults(null);
  #chosen = false;
  #notice = "";

  connectedCallback(): void {
    const shadow = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = panelCss;
    const mount = document.createElement("div");
    shadow.replaceChildren(style, mount);
    this.#root = createRoot(mount);
    const stored = loadStored(this.getAttribute("storage-key"));
    this.#chosen = stored !== null;
    this.#settings = reconcile(withDefaults(stored), this.#options);
    this.#fetchOptions();
    this.#render();
  }

  disconnectedCallback(): void {
    this.#root?.unmount();
    this.#root = null;
  }

  attributeChangedCallback(name: string): void {
    if (!this.#root) return;
    if (name === "options-url") this.#fetchOptions();
    else this.#render();
  }

  get value(): ArtSettings {
    return this.#settings;
  }

  set value(next: Partial<ArtSettings>) {
    this.#chosen = true;
    this.#settings = reconcile(withDefaults(next), this.#options);
    this.#render();
  }

  set options(next: ArtOptions) {
    this.#options = next;
    const start = this.#chosen
      ? this.#settings
      : withDefaults(next.defaults);
    this.#settings = reconcile(start, next);
    this.#render();
  }

  #fetchOptions(): void {
    const url = this.getAttribute("options-url");
    if (!url) return;
    this.#notice = "Loading models…";
    loadOptions(url).then(
      (loaded) => {
        this.#notice = "";
        this.options = loaded;
      },
      (error: Error) => {
        this.#notice = `Could not load models: ${error.message}`;
        this.#render();
      },
    );
  }

  #changed(next: ArtSettings): void {
    this.#chosen = true;
    this.#settings = next;
    saveStored(this.getAttribute("storage-key"), next);
    this.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: next }));
    this.#render();
  }

  #hiddenFields(): ArtFieldName[] {
    const raw = this.getAttribute("hide-fields") ?? "";
    return raw.split(/[\s,]+/).filter(Boolean) as ArtFieldName[];
  }

  #render(): void {
    this.#root?.render(
      <ArtSettingsPanel
        options={this.#options} value={this.#settings}
        hidden={this.#hiddenFields()} notice={this.#notice}
        onChange={(next) => this.#changed(next)}
      />,
    );
  }
}
