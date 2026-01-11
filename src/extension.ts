import * as vscode from "vscode";

type SignalValue =
	| "off"
	| "on"
	| "auto"
	| { sound?: "off" | "on" | "auto"; announcement?: "off" | "on" | "auto" };

const SIGNAL_KEYS = [
	"accessibility.signals.chatResponseReceived",
	"accessibility.signals.chatUserActionRequired",
] as const;

const STATE_KEY = "copilotFocus.prevSignalValues.v1";

function toObject(v: SignalValue | undefined): { sound?: string; announcement?: string } {
	if (!v) {
		return {};
	}
	if (typeof v === "string") {
		return { sound: v };
	}
	return { ...v };
}

async function updateSignalSound(
	key: string,
	sound: "on" | "off",
	prev: Record<string, unknown>
) {
	const cfg = vscode.workspace.getConfiguration();
	const cur = cfg.get<SignalValue>(key);

	// Save the original value once (so we can restore later)
	if (!(key in prev)) {
		prev[key] = cur ?? null;
	}

	const obj = toObject(cur);

	// Only change sound; preserve announcement if present
	const next = { ...obj, sound };

	await cfg.update(key, next, vscode.ConfigurationTarget.Global);
}

async function applyForFocus(focused: boolean, prev: Record<string, unknown>) {
	// Focused => silence; Unfocused => enable
	const sound: "on" | "off" = focused ? "off" : "on";
	for (const key of SIGNAL_KEYS) {
		await updateSignalSound(key, sound, prev);
	}
}

async function restorePrevious(context: vscode.ExtensionContext, output: vscode.OutputChannel) {
	const prev =
		context.globalState.get<Record<string, unknown>>(STATE_KEY) ?? {};

	const cfg = vscode.workspace.getConfiguration();

	let restoredAny = false;

	for (const key of SIGNAL_KEYS) {
		if (!(key in prev)) {
			continue;
		}
		restoredAny = true;

		const v = prev[key];

		// v === null means "there was no setting" => remove the user setting
		if (v === null || typeof v === "undefined") {
			await cfg.update(key, undefined, vscode.ConfigurationTarget.Global);
		} else {
			await cfg.update(key, v, vscode.ConfigurationTarget.Global);
		}
	}

	// Clear stored originals so we don't "restore" twice
	await context.globalState.update(STATE_KEY, {});

	if (restoredAny) {
		output.appendLine("Restored previous chat signal settings and cleared stored state.");
		vscode.window.showInformationMessage("Copilot Focus: restored previous settings.");
	} else {
		output.appendLine("No stored previous settings found to restore.");
		vscode.window.showInformationMessage("Copilot Focus: nothing to restore.");
	}
}

export async function activate(context: vscode.ExtensionContext) {
	const output = vscode.window.createOutputChannel("Copilot Focus");
	context.subscriptions.push(output);

	// Commands
	context.subscriptions.push(
		vscode.commands.registerCommand("copilotFocus.showOutput", () => output.show(true))
	);

	context.subscriptions.push(
		vscode.commands.registerCommand("copilotFocus.restore", async () => {
		try {
			await restorePrevious(context, output);
		} catch (e: any) {
			output.appendLine(`Restore failed: ${e?.message ?? String(e)}`);
			vscode.window.showErrorMessage("Copilot Focus: restore failed (see Output).");
		}
		})
	);

	// Load previous state map (may already contain originals)
	const prev: Record<string, unknown> =
		context.globalState.get<Record<string, unknown>>(STATE_KEY) ?? {};

	const savePrev = async () => {
		await context.globalState.update(STATE_KEY, prev);
	};

	// Apply immediately on startup
	try {
		await applyForFocus(vscode.window.state.focused, prev);
		await savePrev();
		output.appendLine(
			`Applied focus=${vscode.window.state.focused} => sound=${vscode.window.state.focused ? "off" : "on"}`
		);
	} catch (e: any) {
		output.appendLine(`Error applying initial state: ${e?.message ?? String(e)}`);
	}

	// React to focus changes
	const disp = vscode.window.onDidChangeWindowState(async (e) => {
		try {
			await applyForFocus(e.focused, prev);
			await savePrev();
			output.appendLine(`Focus=${e.focused} => sound=${e.focused ? "off" : "on"}`);
		} catch (err: any) {
			output.appendLine(`Error on focus change: ${err?.message ?? String(err)}`);
		}
	});

	context.subscriptions.push(disp);
}

export function deactivate() {
	// No-op; restoration is explicitly via the Restore command.
}
