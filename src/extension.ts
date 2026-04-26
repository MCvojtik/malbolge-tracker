import * as vscode from 'vscode';

const decorationType = vscode.window.createTextEditorDecorationType({
    after: {
        margin: '0 0 0 3em',
        color: '#888888',
        fontStyle: 'italic'
    }
});

const getInstructionName = (inst: number): string => {
    switch (inst) {
        case 4:  return 'JMP         C = [D]';
        case 5:  return 'OUTPUT      PRINT(A%256)';
        case 23: return 'INPUT      A = INPUT';
        case 39: return 'TRITWISE   A = [D] = ROTATE_RIGHT([D])';
        case 40: return 'SET        D = [D]';
        case 62: return 'CRAZY      A = [D] = CRAZY_OP';
        case 68: return 'NOP';
        case 81: return 'STOP';
        default: return 'INVALID / CRASH';
    }
};

export function activate(context: vscode.ExtensionContext) {

    const updateDecorations = (editor: vscode.TextEditor) => {
        if (!editor || editor.document.languageId !== 'malbolge') { return; }
        
        const decorations: vscode.DecorationOptions[] = [];
        let charIndex = 0;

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
                        after: { contentText: `[c: ${charIndex} | ${instruction}    | ${instName}]` }
                    }
                });
                charIndex++;
            }
        }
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

    vscode.workspace.onWillSaveTextDocument(event => {
        if (event.document.languageId === 'malbolge') {
            const editor = vscode.window.activeTextEditor;
            if (!editor) return;

            const text = event.document.getText().replace(/\s/g, '');
            const formatted = text.split('').join('\n');
            
            const fullRange = new vscode.Range(
                event.document.positionAt(0),
                event.document.positionAt(event.document.getText().length)
            );

            const edit = new vscode.TextEdit(fullRange, formatted);
            event.waitUntil(Promise.resolve([edit]));
        }
    });

    if (vscode.window.activeTextEditor) {
        updateDecorations(vscode.window.activeTextEditor);
    }
}

export function deactivate() {}