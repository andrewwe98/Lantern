# Lantern design guide

## Product character

Lantern should feel quiet, capable, and personal rather than like a busy hosted chat dashboard. Its design makes the local-first promise visible at every important moment: the selected model is in the top bar, connection state is a small clear dot, and the composer reiterates that the conversation runs locally.

## Core layout

```text
┌────────────────────┬──────────────────────────────────────────┐
│ Lantern            │  • llama3.2:3b                 Local only │
│ + New conversation ├──────────────────────────────────────────┤
│                    │                                          │
│                    │  [Lantern]  Welcome and streamed answer  │
│   Private by       │                                          │
│   design           │                         [You] message    │
│                    │                                          │
│ Local workspace    ├──────────────────────────────────────────┤
│                    │  Message Lantern…                   [↑]  │
└────────────────────┴──────────────────────────────────────────┘
```

The large desktop canvas gives responses room to read, while the sidebar is intentionally sparse. On narrow layouts the sidebar becomes a revealable drawer and the mobile companion keeps only the status, settings, conversation, and composer.

## Visual tokens

| Token | Value | Purpose |
| --- | --- | --- |
| `night` | `#08111f` | Primary app background |
| `panel` | `#12233d` | Composer / elevated surface |
| `ink-light` | `#edf2ff` | Primary readable text |
| `muted` | `#8291b3` | Labels and metadata |
| `local-blue` | `#a6c6ff` | Active send action and local status accent |
| `ready-mint` | `#73e3bb` | Connected status |
| `warning-peach` | `#ffbb8b` | Actionable local setup warning |

Typography uses the system UI face for native clarity. The visual hierarchy is driven by weight, luminance, and spacing rather than decorative type. The custom Lantern icon combines a deep navy surface, indigo glow, and warm light core to signal a helpful presence without looking like a cloud brand.

## Interaction rules

- The composer is unavailable until a local model is reachable; it explains the precise next step instead of silently failing.
- `Enter` sends on desktop; `Shift + Enter` creates a line break.
- Streaming creates a reserved assistant bubble immediately, so the user gets responsive confirmation before the first token returns.
- Starting a new conversation clears only memory state; it does not delete a database because v0.1 does not create one.
- The iOS settings affordance always makes the Mac engine address visible and editable.

## Accessibility

- All interactive controls use native buttons, selects, or text inputs with readable labels.
- Text contrast is designed for dark backgrounds; muted text is used only for secondary metadata.
- Layout remains usable at narrow widths, and reduced-motion preferences disable animation.
- Status is expressed with both color and words such as `Local only`, `Ready`, or `Engine unavailable`.

## Asset production

The repository includes a 1024 px master PNG at `assets/lantern-icon.png`. It is copied into the iOS asset location and Electron development shell. The icon was generated specifically for this project with the prompt: “a warmly glowing lantern whose light subtly suggests a speech bubble; no text, no logos; deep midnight, indigo, cyan, and peach; premium rounded app-icon finish.”

For an App Store or notarized Mac release, retain the 1024 px master and export platform-specific icons during the signing pipeline.
