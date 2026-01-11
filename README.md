# Copilot Focus

Plays Copilot Chat / Agent-mode sounds **only when VS Code is not focused**.

It does this by toggling VS Code’s built-in chat accessibility signals based on window focus:

- When VS Code is **focused**: sound is **off**
- When VS Code is **unfocused**: sound is **on**

This is intentionally simple and robust: it avoids trying to infer Copilot internal state and instead relies on the chat signals already emitted by VS Code.

## What it changes

This extension updates these user settings (Global/User scope):

- `accessibility.signals.chatResponseReceived`
- `accessibility.signals.chatUserActionRequired`

Only the `sound` field is modified; any existing `announcement` setting is preserved.

The extension stores your previous values so they can be restored.

## Commands

- **Copilot Focus: Restore Previous Settings**
  Restores your previous values for the two settings above and clears the stored state.

- **Copilot Focus: Show Output**
  Opens the output channel for troubleshooting.

## Usage

1. Install the extension.
2. Start using Copilot Chat / Agent mode.
3. Switch to another app (so VS Code is not focused).
4. When Copilot finishes responding or needs your input, you should hear a sound.

When you return to VS Code, sounds are automatically disabled again.

## Troubleshooting

Open:

- Command Palette → `Copilot Focus: Show Output`

If you want to undo everything:

- Command Palette → `Copilot Focus: Restore Previous Settings`

## Notes / limitations

- This gates the *chat* signals. If you rely on those signals always being audible while VS Code is focused, this extension will intentionally silence them.
- If another extension or sync process continuously overwrites these two settings, you may see them “fight”. The Output channel will show focus changes and updates.

## License

MIT
