function computeHash(lineContent) {
  const sum = lineContent.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return sum.toString(36).padStart(2, '0').slice(0, 2);
}

function tagLines(fileContent) {
  const lines = fileContent.split('\n');
  return lines.map((line, index) => {
    const lineNum = String(index + 1).padStart(2, '0');
    const hash = computeHash(line);
    return `${lineNum}#${hash}| ${line}`;
  }).join('\n');
}

function stripTags(taggedContent) {
  return taggedContent.split('\n').map(line => {
    const match = line.match(/^\d{2}#[A-Za-z0-9]{2}\| /);
    if (match) {
      return line.slice(match[0].length);
    }
    return line;
  }).join('\n');
}

function extractLineRefHash(lineRef) {
  const match = lineRef.match(/^(\d{2})#([A-Za-z0-9]{2})$/);
  if (!match) return null;
  return {
    lineNum: parseInt(match[1], 10),
    hash: match[2]
  };
}

function validateEdit(taggedContent, lineRef, expectedHash) {
  const parsed = extractLineRefHash(lineRef);
  if (!parsed) return false;

  const lines = taggedContent.split('\n');
  const targetLine = lines[parsed.lineNum - 1];
  if (!targetLine) return false;

  const match = targetLine.match(/^(\d{2})#([A-Za-z0-9]{2})\| /);
  if (!match) return false;

  return match[2] === expectedHash;
}

function applyHashEdit(taggedContent, lineRef, newContent) {
  const parsed = extractLineRefHash(lineRef);
  if (!parsed) {
    return { success: false, result: taggedContent, error: 'Invalid line reference format' };
  }

  if (!validateEdit(taggedContent, lineRef, parsed.hash)) {
    return { success: false, result: taggedContent, error: 'Hash mismatch — file changed since last read' };
  }

  const lines = taggedContent.split('\n');
  const newHash = computeHash(newContent);
  const lineNumStr = parsed.lineNum.toString().padStart(2, '0');
  const newLine = `${lineNumStr}#${newHash}| ${newContent}`;
  lines[parsed.lineNum - 1] = newLine;

  return { success: true, result: lines.join('\n') };
}

export {
  tagLines,
  stripTags,
  validateEdit,
  applyHashEdit
};