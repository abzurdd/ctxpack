const path = require('path');
const { scanDirectory } = require('./scanner');
const { computeStats } = require('./tokenizer');
const { buildDirectoryTree, formatMarkdown, formatMarkdownFiles, formatXml, formatJson } = require('./formatter');

function pack(targetDir = '.', options = {}) {
  const rootPath = path.resolve(targetDir);
  const scan = scanDirectory(rootPath, options);
  const { root, warnings } = scan;
  const files = scan.files.filter(file => file.fullPath !== options.templatePath);
  const stats = computeStats(files);

  const format = (options.format || 'markdown').toLowerCase();
  let content = '';

  if (options.template !== undefined) {
    if (format !== 'markdown') throw new Error('A template requires Markdown output.');
    const parts = {
      directory_tree: buildDirectoryTree(files),
      files: formatMarkdownFiles(files),
      total_tokens: String(stats.estimatedTokens.claude)
    };
    content = options.template.replace(/{{(directory_tree|files|total_tokens)}}/g, (_, key) => parts[key]);
  } else if (format === 'xml') {
    content = formatXml(files, root, stats);
  } else if (format === 'json') {
    content = formatJson(files, root, stats);
  } else {
    content = formatMarkdown(files, root, stats);
  }

  return {
    content,
    stats,
    warnings,
    files,
    root
  };
}

module.exports = {
  pack
};

