import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
  const disposable = vscode.commands.registerCommand('apimon.openDashboard', () => {
    const panel = vscode.window.createWebviewPanel(
      'apimonDashboard',
      'API Monitor',
      vscode.ViewColumn.One,
      { enableScripts: true }
    );

    const backendUrl = process.env.VITE_BACKEND_URL || 'http://localhost:4000';
    panel.webview.html = getHtml(backendUrl);
  });

  context.subscriptions.push(disposable);
}

export function deactivate() {}

function getHtml(backendUrl: string): string {
  // Simple iframe embedding the frontend dev server/dashboard
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>API Monitor</title>
    <style>html,body,iframe{height:100%;width:100%;margin:0;padding:0;border:0}</style>
  </head>
  <body>
    <iframe src="http://localhost:5173" sandbox="allow-scripts allow-same-origin allow-forms"></iframe>
  </body>
</html>`;
}
