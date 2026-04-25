import * as vscode from 'vscode';

// Definujeme vzhled našeho "ghost textu"
const decorationType = vscode.window.createTextEditorDecorationType({
    after: {
        margin: '0 0 0 3em',
        color: '#888888', // Tmavě šedá
        fontStyle: 'italic'
    }
});

// Oficiální převodní tabulka instrukcí Malbolge
const getInstructionName = (inst: number): string => {
    switch (inst) {
        case 4: return 'JMP d=[d] (j)';
        case 5: return 'JMP c=[d] (i)';
        case 23: return 'ROTR (*)';       // Rotace paměti
        case 39: return 'CRAZY (p)';      // Crazy operace
        case 40: return 'PRINT (<)';      // Tisk znaku
        case 62: return 'INPUT (/)';      // Načtení znaku
        case 68: return 'HALT (v)';       // Zastavení programu
        case 81: return 'NOP (o)';        // Neudělá nic
        default: return 'INVALID / CRASH';// Spadne to
    }
};

export function activate(context: vscode.ExtensionContext) {

    const updateDecorations = (editor: vscode.TextEditor) => {
        if (!editor || editor.document.languageId !== 'malbolge') { return; }

        const rawText = editor.document.getText();
        const cleanText = rawText.replace(/\s/g, '');
        
        const decorations: vscode.DecorationOptions[] = [];
        let charIndex = 0;

        for (let lineNum = 0; lineNum < editor.document.lineCount; lineNum++) {
            const line = editor.document.lineAt(lineNum);
            const lineText = line.text.trim();

            if (lineText.length > 0) {
                const char = lineText[0];
                const ascii = char.charCodeAt(0);
                
                // Výpočet instrukce
                const instruction = (ascii + charIndex) % 94;
                
                // Získání názvu instrukce
                const instName = getInstructionName(instruction);

                const range = new vscode.Range(lineNum, 0, lineNum, lineText.length);
                decorations.push({
                    range,
                    renderOptions: {
                        // Tady jsme přidali proměnnou ${instName} nakonec!
                        after: { contentText: `[c: ${charIndex} | inst: ${instruction} | ${instName}]` }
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