import * as vscode from 'vscode';

const decorationType = vscode.window.createTextEditorDecorationType({
    after: {
        margin: '0 0 0 3em',
        color: '#888888',
        fontStyle: 'italic',
        textDecoration: 'none; white-space: pre;'
    }
});

const headerDecorationType = vscode.window.createTextEditorDecorationType({
    after: {
        color: '#888888',
        fontWeight: 'bold',
        margin: '0 0 0 1em',
        textDecoration: 'none; white-space: pre;'
    }
});

const getInstructionName = (inst: number): string => {
    switch (inst) {
        case 4:  return 'JMP        C = [D]';
        case 5:  return 'OUTPUT     PRINT(A%256)';
        case 23: return 'INPUT      A = INPUT';
        case 39: return 'TRITWISE   A = [D] = ROTATE_RIGHT([D])';
        case 40: return 'SET        D = [D]';
        case 62: return 'CRAZY      A = [D] = CRAZY_OP';
        case 68: return 'NOP';
        case 81: return 'STOP';
        default: return 'INVALID / CRASH';
    }
};

const HEADER_LINES = [
    '--- MALBOLGE INSTRUCTIONS ---',
    '4:   JMP        C = [D]',
    '5:   OUTPUT     PRINT(A%256)',
    '23:  INPUT      A = INPUT',
    '39:  TRITWISE   A = [D] = ROTATE_RIGHT([D])',
    '40:  SET        D = [D]',
    '62:  CRAZY      A = [D] = CRAZY_OP',
    '68:  NOP',
    '81:  STOP',
    '-----------------------------'
];

const getSafeChar = (code: number): string => {
    if (code < 32 || code === 127) return 'CTRL';
    if (code === 32) return 'SPACE';
    if (code === 60) return '&lt;';
    if (code === 62) return '&gt;';
    if (code === 38) return '&amp;';
    return String.fromCharCode(code);
};

const getWebviewContent = (): string => {
    let rows = '';
    for (let i = 0; i <= 31; i++) {
        const c1 = i;
        const c2 = i + 32;
        const c3 = i + 64;
        const c4 = i + 96;
        rows += `<tr>
            <td>${c1}</td><td>${getSafeChar(c1)}</td>
            <td>${c2}</td><td>${getSafeChar(c2)}</td>
            <td>${c3}</td><td>${getSafeChar(c3)}</td>
            <td>${c4}</td><td>${getSafeChar(c4)}</td>
        </tr>`;
    }
    
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: var(--vscode-font-family); padding: 5px; color: var(--vscode-editor-foreground); background-color: var(--vscode-editor-background); }
        table { border-collapse: collapse; width: 100%; text-align: left; font-size: 11px; line-height: 1; }
        th, td { border: 1px solid var(--vscode-panel-border); padding: 2px 4px; }
        th { background-color: var(--vscode-editor-inactiveSelectionBackground); }
    </style>
</head>
<body>
    <table>
        <tr>
            <th>DEC</th><th>CHAR</th>
            <th>DEC</th><th>CHAR</th>
            <th>DEC</th><th>CHAR</th>
            <th>DEC</th><th>CHAR</th>
        </tr>
        ${rows}
    </table>
</body>
</html>`;
};

export function activate(context: vscode.ExtensionContext) {
    let asciiPanel: vscode.WebviewPanel | undefined = undefined;

    const copyCleanCommand = vscode.commands.registerCommand('malbolgeTracker.copyClean', () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;

        let copiedText = '';
        for (const selection of editor.selections) {
            const rawText = editor.document.getText(selection);
            copiedText += rawText.replace(/\s/g, '');
        }

        vscode.env.clipboard.writeText(copiedText);
    });

    context.subscriptions.push(copyCleanCommand);

    const checkAndManagePanel = () => {
        const hasMalbolge = vscode.window.visibleTextEditors.some(e => e.document.languageId === 'malbolge');
        
        if (hasMalbolge) {
            if (!asciiPanel) {
                asciiPanel = vscode.window.createWebviewPanel(
                    'asciiTable',
                    'ASCII Table',
                    { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
                    { enableScripts: false }
                );
                asciiPanel.webview.html = getWebviewContent();
                
                asciiPanel.onDidDispose(() => {
                    asciiPanel = undefined;
                }, null, context.subscriptions);
            }
        } else {
            if (asciiPanel) {
                asciiPanel.dispose();
            }
        }
    };

    const updateDecorations = (editor: vscode.TextEditor) => {
        if (!editor || editor.document.languageId !== 'malbolge') { return; }

        const decorations: vscode.DecorationOptions[] = [];
        const headerDecorations: vscode.DecorationOptions[] = [];
        let charIndex = 0;

        for (let i = 0; i < HEADER_LINES.length; i++) {
            if (i < editor.document.lineCount) {
                const line = editor.document.lineAt(i);
                if (line.text.trim() === '') {
                    headerDecorations.push({
                        range: new vscode.Range(i, 0, i, 0),
                        renderOptions: {
                            after: { contentText: HEADER_LINES[i] }
                        }
                    });
                }
            }
        }

        for (let lineNum = 0; lineNum < editor.document.lineCount; lineNum++) {
            const line = editor.document.lineAt(lineNum);
            const lineText = line.text.trim();

            if (lineText.length > 0) {
                const char = lineText[0];
                const ascii = char.charCodeAt(0);
                
                const instruction = (ascii + charIndex) % 94;
                const instName = getInstructionName(instruction);

                const range = new vscode.Range(lineNum, 0, lineNum, lineText.length);
                
                decorations.push({
                    range,
                    renderOptions: {
                        after: { contentText: `[ ${charIndex.toString().padEnd(4)} | ${instruction.toString().padEnd(2)} | ${instName}]` }
                    }
                });
                charIndex++;
            }
        }
        
        editor.setDecorations(headerDecorationType, headerDecorations);
        editor.setDecorations(decorationType, decorations);
    };

    vscode.workspace.onDidChangeTextDocument(event => {
        const editor = vscode.window.activeTextEditor;
        if (editor && event.document === editor.document) {
            updateDecorations(editor);
        }
    });

    vscode.window.onDidChangeActiveTextEditor(editor => {
        if (editor) { updateDecorations(editor); }
    });

    vscode.window.onDidChangeVisibleTextEditors(() => {
        checkAndManagePanel();
    });

    vscode.workspace.onWillSaveTextDocument(event => {
        if (event.document.languageId === 'malbolge') {
            const editor = vscode.window.activeTextEditor;
            if (!editor) return;

            const text = event.document.getText().replace(/\s/g, '');
            const headerSpace = '\n'.repeat(HEADER_LINES.length);
            const formatted = headerSpace + text.split('').join('\n');
            
            const fullRange = new vscode.Range(
                event.document.positionAt(0),
                event.document.positionAt(event.document.getText().length)
            );

            const edit = new vscode.TextEdit(fullRange, formatted);
            event.waitUntil(Promise.resolve([edit]));
        }
    });

    checkAndManagePanel();

    if (vscode.window.activeTextEditor) {
        updateDecorations(vscode.window.activeTextEditor);
    }
}

export function deactivate() {}