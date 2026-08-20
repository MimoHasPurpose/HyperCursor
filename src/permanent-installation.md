cd .\HyperCursor
npm install
npm run compile
npx @vscode/vsce package --no-dependencies
code --install-extension .\hyper-cursor-0.2.0.vsix