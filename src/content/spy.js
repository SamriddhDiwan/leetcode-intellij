// spy.js - Basic C++ Linter for LeetCode Monaco
(function() {
  console.log("IntelliJ Spy: C++ Linter Active");

  const CPP_KEYWORDS = new Set([
    'int', 'float', 'double', 'char', 'bool', 'void', 'long', 'short', 'unsigned', 'signed',
    'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break', 'continue', 'return',
    'class', 'struct', 'public', 'private', 'protected', 'virtual', 'override', 'const',
    'static', 'new', 'delete', 'this', 'nullptr', 'true', 'false', 'sizeof', 'typedef',
    'using', 'namespace', 'template', 'typename', 'auto', 'register', 'volatile', 'extern',
    'inline', 'enum', 'union', 'goto', 'try', 'catch', 'throw', 'default', 'friend',
    'operator', 'explicit', 'mutable', 'constexpr', 'decltype', 'noexcept', 'final',
    'string', 'vector', 'map', 'set', 'unordered_map', 'unordered_set', 'pair', 'queue',
    'stack', 'deque', 'list', 'priority_queue', 'array', 'bitset', 'cout', 'cin', 'endl',
    'min', 'max', 'sort', 'swap', 'push_back', 'pop_back', 'size', 'empty', 'begin', 'end',
    'first', 'second', 'insert', 'erase', 'find', 'count', 'clear', 'resize', 'reserve',
    'front', 'back', 'top', 'pop', 'push', 'emplace', 'emplace_back', 'make_pair',
    'to_string', 'stoi', 'stol', 'stoll', 'stof', 'stod', 'abs', 'sqrt', 'pow', 'log',
    'ceil', 'floor', 'round', 'INT_MAX', 'INT_MIN', 'LONG_MAX', 'LONG_MIN', 'NULL',
    'ListNode', 'TreeNode', 'next', 'val', 'left', 'right', 'head', 'tail', 'node', 'root',
    'Solution', 'main', 'std', 'printf', 'scanf', 'puts', 'gets', 'getchar', 'putchar'
  ]);

  const TYPE_KEYWORDS = new Set([
    'int', 'float', 'double', 'char', 'bool', 'void', 'long', 'short', 'unsigned', 'signed',
    'string', 'vector', 'map', 'set', 'unordered_map', 'unordered_set', 'pair', 'queue',
    'stack', 'deque', 'list', 'priority_queue', 'array', 'bitset', 'auto',
    'ListNode', 'TreeNode'
  ]);

  function checkParentheses(code, lines) {
    const markers = [];
    const stack = [];
    const pairs = { '(': ')', '{': '}', '[': ']' };
    const openBrackets = new Set(['(', '{', '[']);
    const closeBrackets = { ')': '(', '}': '{', ']': '[' };

    let inString = false;
    let inChar = false;
    let inLineComment = false;
    let inBlockComment = false;
    let stringChar = '';

    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
      const line = lines[lineIdx];
      inLineComment = false;

      for (let colIdx = 0; colIdx < line.length; colIdx++) {
        const char = line[colIdx];
        const nextChar = line[colIdx + 1];
        const prevChar = line[colIdx - 1];

        // Handle block comment end
        if (inBlockComment) {
          if (char === '*' && nextChar === '/') {
            inBlockComment = false;
            colIdx++;
          }
          continue;
        }

        // Handle line comment
        if (inLineComment) continue;

        // Check for comment start
        if (char === '/' && nextChar === '/') {
          inLineComment = true;
          continue;
        }
        if (char === '/' && nextChar === '*') {
          inBlockComment = true;
          colIdx++;
          continue;
        }

        // Handle strings
        if ((char === '"' || char === "'") && prevChar !== '\\') {
          if (!inString && !inChar) {
            inString = char === '"';
            inChar = char === "'";
            stringChar = char;
          } else if (char === stringChar) {
            inString = false;
            inChar = false;
          }
          continue;
        }

        if (inString || inChar) continue;

        // Track brackets
        if (openBrackets.has(char)) {
          stack.push({ char, line: lineIdx + 1, col: colIdx + 1 });
        } else if (closeBrackets[char]) {
          if (stack.length === 0) {
            markers.push({
              message: `Unmatched closing '${char}'`,
              severity: 8,
              startLineNumber: lineIdx + 1,
              startColumn: colIdx + 1,
              endLineNumber: lineIdx + 1,
              endColumn: colIdx + 2
            });
          } else {
            const last = stack.pop();
            if (closeBrackets[char] !== last.char) {
              markers.push({
                message: `Mismatched bracket: expected '${pairs[last.char]}' but found '${char}'`,
                severity: 8,
                startLineNumber: lineIdx + 1,
                startColumn: colIdx + 1,
                endLineNumber: lineIdx + 1,
                endColumn: colIdx + 2
              });
            }
          }
        }
      }
    }

    // Report unclosed brackets
    for (const unclosed of stack) {
      markers.push({
        message: `Unclosed '${unclosed.char}'`,
        severity: 8,
        startLineNumber: unclosed.line,
        startColumn: unclosed.col,
        endLineNumber: unclosed.line,
        endColumn: unclosed.col + 1
      });
    }

    return markers;
  }

  function checkUndeclaredVariables(code, lines) {
    const markers = [];
    const declaredVars = new Set();
    
    // Remove comments and strings for parsing
    const cleanCode = code
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/"(?:[^"\\]|\\.)*"/g, '""')
      .replace(/'(?:[^'\\]|\\.)*'/g, "''");

    const cleanLines = cleanCode.split('\n');

    // First pass: collect all declared variables
    for (const line of cleanLines) {
      // Match: type varName (handles: int x, int* x, int& x, vector<int> x, etc.)
      const declPattern = /\b([a-zA-Z_]\w*(?:\s*<[^>]+>)?)\s*[*&]?\s+([a-zA-Z_]\w*)\s*(?=[=;,\)\[]|$)/g;
      let match;
      while ((match = declPattern.exec(line)) !== null) {
        const type = match[1].trim();
        const varName = match[2];
        if (TYPE_KEYWORDS.has(type.split('<')[0])) {
          declaredVars.add(varName);
        }
      }

      // Match for-loop declarations: for (int i = 0; ...)
      const forPattern = /\bfor\s*\(\s*([a-zA-Z_]\w*(?:\s*<[^>]+>)?)\s+([a-zA-Z_]\w*)/g;
      while ((match = forPattern.exec(line)) !== null) {
        declaredVars.add(match[2]);
      }

      // Match function parameters
      const paramPattern = /\(([^)]*)\)/g;
      while ((match = paramPattern.exec(line)) !== null) {
        const params = match[1].split(',');
        for (const param of params) {
          const paramMatch = param.match(/([a-zA-Z_]\w*(?:\s*<[^>]+>)?)\s*[*&]?\s+([a-zA-Z_]\w*)/);
          if (paramMatch) {
            declaredVars.add(paramMatch[2]);
          }
        }
      }
    }

    // Second pass: find usages of undeclared variables
    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
      const originalLine = lines[lineIdx];
      const cleanLine = cleanLines[lineIdx] || '';
      
      // Skip if line is mostly a comment
      if (originalLine.trim().startsWith('//') || originalLine.trim().startsWith('/*')) continue;

      // Find all identifiers used in assignments or expressions
      const usagePattern = /\b([a-zA-Z_]\w*)\s*(?=[+\-*/%=<>!&|^\[])/g;
      let match;
      while ((match = usagePattern.exec(cleanLine)) !== null) {
        const varName = match[1];
        
        // Skip keywords, types, and known functions
        if (CPP_KEYWORDS.has(varName)) continue;
        if (declaredVars.has(varName)) continue;
        
        // Find position in original line
        const col = originalLine.indexOf(varName, match.index);
        if (col === -1) continue;

        markers.push({
          message: `'${varName}' was not declared in this scope`,
          severity: 8,
          startLineNumber: lineIdx + 1,
          startColumn: col + 1,
          endLineNumber: lineIdx + 1,
          endColumn: col + 1 + varName.length
        });
      }
    }

    return markers;
  }

  const runLinter = () => {
    if (!window.monaco) {
      console.log("Monaco not found");
      return;
    }

    const model = monaco.editor.getModels()[0];
    if (!model) {
      console.log("Monaco model not found");
      return;
    }

    const code = model.getValue();
    const lines = code.split('\n');
    
    const markers = [
      ...checkParentheses(code, lines),
      ...checkUndeclaredVariables(code, lines)
    ];

    monaco.editor.setModelMarkers(model, "intellij-lite", markers);
  };

  const startObserving = () => {
    if (window.monaco && monaco.editor.getModels().length > 0) {
      console.log("Monaco loaded - C++ Linter started");
      const model = monaco.editor.getModels()[0];
      model.onDidChangeContent(() => runLinter());
      runLinter();
    } else {
      setTimeout(startObserving, 500);
    }
  };

  startObserving();
})();
