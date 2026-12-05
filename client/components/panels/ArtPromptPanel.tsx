import { Fragment, useState, useEffect } from "react";
import { Alert } from "react-bootstrap";
import { PromptTextareas } from "./art-prompt/PromptTextareas";
import { PromptControls } from "./art-prompt/PromptControls";
import { useArtPromptState } from "./art-prompt/useArtPromptState";
import GenerationInfoPanel from "./art-prompt/GenerationInfoPanel";
import ArtPanelPopup from "./art-prompt/ArtPanelPopup";
import PromptSettingsPopup from "./art-prompt/PromptSettingsPopup";
import SourceImagePanel from "./art-prompt/SourceImagePanel";
import styles from "./ArtPromptPanel.module.css";

// side-effect: injects CSS for the progress bar
import "./art-prompt/ArtShared";

export default function ArtPromptPanel({
  visible = true,
  generationType: externalGenerationType,
  onGenerationTypeChange: externalOnGenerationTypeChange,
}: {
  visible?: boolean;
  generationType?: "txt2img" | "img2img" | "inpaint";
  onGenerationTypeChange?: (v: "txt2img" | "img2img" | "inpaint") => void;
}) {
  const s = useArtPromptState({ generationType: externalGenerationType });

  // Use external generationType props when provided (e.g. from CanvasPanel),
  // otherwise fall back to the internal state from useArtPromptState.
  const genType = externalGenerationType ?? s.generationType;
  const onGenTypeChange = externalOnGenerationTypeChange ?? s.setGenerationType;

  const [showInfo, setShowInfo] = useState(() => {
    try {
      return (
        localStorage.getItem("airunner_show_gen_info") !== "false"
      );
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("airunner_show_gen_info", String(showInfo));
    } catch {}
  }, [showInfo]);

  if (!visible) return null;

  return (
    <Fragment>
      <div className="flex-grow-1 d-flex flex-column overflow-hidden w-100">
        <div className="d-flex flex-column flex-grow-1 overflow-hidden">
          <div
            className={`flex-grow-1 d-flex flex-column bg-theme-panel overflow-hidden min-h-0 ${styles.panel}`}
          >

            <PromptTextareas
              prompt={s.prompt}
              secondaryPrompt={s.secondaryPrompt}
              negativePrompt={s.negativePrompt}
              secondaryNegativePrompt={s.secondaryNegativePrompt}
              isMultiPrompt={s.isMultiPrompt}
              generating={s.generating}
              onPromptChange={(v) => {
                s.setPrompt(v);
                s.persist({ prompt: v });
              }}
              onSecondaryPromptChange={(v) => {
                s.setSecondaryPrompt(v);
                s.persist({ secondary_prompt: v });
              }}
              onNegativePromptChange={(v) => {
                s.setNegativePrompt(v);
                s.persist({ negative_prompt: v });
              }}
              onSecondaryNegativePromptChange={(v) => {
                s.setSecondaryNegativePrompt(v);
                s.persist({ secondary_negative_prompt: v });
              }}
            />

            {/* ── Source image panel (img2img / inpaint) ─────────────
             * Shown only when generation type is img2img or inpaint. */}
            {(genType === "img2img" || genType === "inpaint") && (
              <SourceImagePanel
                generationType={genType}
                strength={s.strength}
                onStrengthChange={s.setStrength}
                feather={s.feather}
                onFeatherChange={s.setFeather}
              />
            )}

            <GenerationInfoPanel
              showInfo={showInfo}
              onToggleShowInfo={() => setShowInfo((v) => !v)}
              settings={s.settings}
              onSettingsChange={s.onSettingsChange}
              options={s.settingsOptions}
              optionsLoading={s.settingsLoading}
              generationType={genType}
              nSamples={s.nSamples}
              imagesPerBatch={s.imagesPerBatch}
              activeLoras={s.activeLoras}
              activeEmbeddings={s.activeEmbeddings}
              isMultiPrompt={s.isMultiPrompt}
              onGenerationTypeChange={onGenTypeChange}
              onNSamplesChange={s.setNSamples}
              onImagesPerBatchChange={s.setImagesPerBatch}
              onToggleLoraPanel={(anchorRect) => s.togglePanel("lora", anchorRect)}
              onToggleEmbeddingsPanel={(anchorRect) =>
                s.togglePanel("embeddings", anchorRect)
              }
              persistGen={s.persistGen}
            />


            {s.errorMessage && (
              <div className={styles.errorWrap}>
                <Alert
                  variant="danger"
                  dismissible
                  className={styles.alert}
                  onClose={() => s.setErrorMessage(null)}
                >
                  {s.errorMessage}
                </Alert>
              </div>
            )}

            <div
              ref={s.toolbarRef}
              className="flex-shrink-0 d-flex flex-column"
            >
              <PromptControls
                ref={s.controlsRef}
                generating={s.generating}
                progress={s.progress}
                phase={s.phase}
                hasPrompt={!!s.prompt.trim()}
                saving={s.saving}
                promptPopupOpen={
                  s.openPopup === "promptSettings"
                }
                promptBtnRef={s.promptBtnRef}
                activeLoras={s.activeLoras}
                activeEmbeddings={s.activeEmbeddings}
                isMultiPrompt={s.isMultiPrompt}
                loraPanelOpen={s.openPanel === "lora"}
                embeddingsPanelOpen={
                  s.openPanel === "embeddings"
                }
                onClear={s.handleClearPrompts}
                onSave={s.handleSavePrompt}
                onToggleSavedPrompts={() =>
                  s.togglePanel("savedPrompts")
                }
                onTogglePromptPopup={() =>
                  s.togglePopup("promptSettings")
                }
                onToggleLora={() => s.togglePanel("lora")}
                onToggleEmbeddings={() =>
                  s.togglePanel("embeddings")
                }
                onGenerate={s.onGenerate}
                onCancel={s.onCancel}
              />
            </div>
          </div>
        </div>
      </div>

      <ArtPanelPopup
        openPanel={s.openPanel}
        anchor={s.artPanelAnchor}
        version={s.settings.version}
        onLoadPrompt={s.handleLoadPrompt}
        onCloseSavedPrompts={() =>
          s.togglePanel("savedPrompts")
        }
      />

      {/* ── Prompt settings popup ──────────────────────── */}
      <PromptSettingsPopup
        anchor={
          s.openPopup === "promptSettings"
            ? s.promptSettingsAnchor
            : null
        }
        saving={s.saving}
        promptEmpty={!s.prompt.trim()}
        onNewPrompt={() => {
          s.handleClearPrompts();
          s.togglePopup("promptSettings");
        }}
        onSavePrompt={() => {
          s.handleSavePrompt();
          s.togglePopup("promptSettings");
        }}
        onLoadSavedPrompts={() => {
          s.togglePanel("savedPrompts");
          s.togglePopup("promptSettings");
        }}
      />
    </Fragment>
  );
}
